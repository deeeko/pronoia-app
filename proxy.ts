import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  PRIVATE_HEADERS,
  SECURITY_HEADERS,
  isPrivatePath,
} from "./lib/security-headers";
import { PROXY_AUTH_OPTIONS } from "@/lib/supabase/config";
import {
  AUTH_COOKIE_RE,
  STAY_SIGNED_IN_COOKIE,
  advanceAuthCache,
  applyStayPolicy,
  authCookieKey,
  isHttpsRequest,
  isRefreshReuseError,
  shouldSkipAuthRefresh,
  staySignedInFromCookie,
  type AuthCacheEntry,
} from "@/lib/session";

/*
 * The session keeper (Next.js 16 proxy.ts). On every request it refreshes the
 * Supabase session if the access token has expired, and passes the new cookies
 * to both the browser response and the downstream server components.
 *
 * Parallel requests with the same expired session share one refresh (a
 * single-flight promise and a short recent cache). This stops two requests
 * rotating the same refresh token at once and revoking the session.
 * Auth cookies follow Stay signed in: 30 days when on, session cookies when off.
 */
type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

type AuthResult = {
  user: User | null;
  cookies: PendingCookie[];
  headers: Record<string, string>;
};

const RECENT_MS = 60_000;
const inFlight = new Map<string, Promise<AuthResult>>();
const recent = new Map<string, AuthCacheEntry<AuthResult>>();

function pruneRecent(now: number) {
  for (const [key, entry] of recent) {
    if (entry.expiresAt <= now) recent.delete(key);
  }
}

function applyCookiesToRequest(request: NextRequest, cookies: readonly PendingCookie[]) {
  for (const cookie of cookies) {
    if (cookie.value === "") request.cookies.delete(cookie.name);
    else request.cookies.set(cookie.name, cookie.value);
  }
}

function restoreRequestCookies(
  request: NextRequest,
  cookies: readonly { name: string; value: string }[],
) {
  for (const { name } of request.cookies.getAll()) request.cookies.delete(name);
  for (const { name, value } of cookies) request.cookies.set(name, value);
}

function authErrorCode(error: unknown): string {
  if (!error || typeof error !== "object") return "unknown";
  const record = error as { code?: unknown; name?: unknown; message?: unknown };
  if (typeof record.code === "string" && record.code.trim()) return record.code.trim();
  if (typeof record.name === "string" && record.name.trim() && record.name !== "Error") {
    return record.name.trim();
  }
  const message = typeof record.message === "string" ? record.message.toLowerCase() : "";
  if (
    message.includes("invalid refresh token") ||
    message.includes("invalid_grant") ||
    message.includes("already used") ||
    message.includes("reuse")
  ) {
    return "refresh_token_reuse";
  }
  return "unknown";
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function applyAuthToResponse(response: NextResponse, auth: AuthResult) {
  for (const cookie of auth.cookies) {
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  for (const [key, value] of Object.entries(auth.headers)) {
    response.headers.set(key, value);
  }
  return response;
}

function applySecurityHeaders(response: NextResponse, pathname: string) {
  for (const header of SECURITY_HEADERS) {
    response.headers.set(header.key, header.value);
  }
  if (isPrivatePath(pathname)) {
    for (const header of PRIVATE_HEADERS) {
      response.headers.set(header.key, header.value);
    }
  }
  return response;
}

function createProxyClient(
  request: NextRequest,
  staySignedIn: boolean,
  secure: boolean,
  autoRefreshToken = true,
) {
  const pending = new Map<string, PendingCookie>();
  const headers: Record<string, string> = {};
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: autoRefreshToken
        ? PROXY_AUTH_OPTIONS
        : { ...PROXY_AUTH_OPTIONS, autoRefreshToken: false },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, responseHeaders) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            pending.set(name, {
              name,
              value,
              options: applyStayPolicy(options, staySignedIn, secure),
            });
          });
          if (responseHeaders) Object.assign(headers, responseHeaders);
        },
      },
    },
  );
  return { supabase, pending, headers };
}

async function resolveAuth(
  request: NextRequest,
  lockKey: string,
  cookieKey: string,
  staySignedIn: boolean,
  secure: boolean,
): Promise<AuthResult> {
  if (cookieKey) {
    const cached = recent.get(lockKey);
    if (cached && cached.expiresAt > Date.now()) return cached.result;
    const waiting = inFlight.get(lockKey);
    if (waiting) return waiting;
  }

  const run = (async (): Promise<AuthResult> => {
    const originalCookies = request.cookies.getAll();

    const localSessionUser = async (): Promise<User | null> => {
      if (!shouldSkipAuthRefresh(originalCookies)) return null;
      try {
        const { supabase } = createProxyClient(request, staySignedIn, secure, false);
        const { data } = await supabase.auth.getSession();
        return data.session?.user ?? null;
      } catch {
        return null;
      }
    };

    const attempt = async (): Promise<{
      user: User | null;
      cookies: PendingCookie[];
      headers: Record<string, string>;
      errorCode: string | null;
    }> => {
      restoreRequestCookies(request, originalCookies);
      const { supabase, pending, headers } = createProxyClient(
        request,
        staySignedIn,
        secure,
      );
      try {
        const { data, error } = await supabase.auth.getUser();
        return {
          user: data.user ?? null,
          cookies: [...pending.values()],
          headers,
          errorCode: error ? authErrorCode(error) : null,
        };
      } catch (error) {
        return {
          user: null,
          cookies: [...pending.values()],
          headers,
          errorCode: authErrorCode(error),
        };
      }
    };

    const localUser = await localSessionUser();
    if (localUser) {
      return { user: localUser, cookies: [], headers: {} };
    }

    let attemptResult = await attempt();
    if (!attemptResult.user && isRefreshReuseError(attemptResult.errorCode)) {
      console.error("[auth-refresh] retrying after refresh failure", {
        code: attemptResult.errorCode ?? "unknown",
      });
      await delay(150);
      attemptResult = await attempt();
    }
    if (!attemptResult.user && attemptResult.errorCode) {
      console.error("[auth-refresh] refresh failed", {
        code: attemptResult.errorCode ?? "unknown",
      });
    }

    const cookies = attemptResult.user
      ? attemptResult.cookies
      : attemptResult.cookies.filter(
          (cookie) => !(AUTH_COOKIE_RE.test(cookie.name) && cookie.value === ""),
        );
    if (!attemptResult.user) restoreRequestCookies(request, originalCookies);

    const result: AuthResult = {
      user: attemptResult.user,
      cookies,
      headers: attemptResult.headers,
    };
    const resultCookieKey = authCookieKey(request.cookies.getAll());
    const refreshedSession = result.cookies.some(
      (cookie) => AUTH_COOKIE_RE.test(cookie.name) && cookie.value !== "",
    );
    if (cookieKey && refreshedSession && resultCookieKey && result.user) {
      const now = Date.now();
      pruneRecent(now);
      advanceAuthCache(recent, cookieKey, result, resultCookieKey, now, RECENT_MS);
      recent.set(lockKey, { result, resultCookieKey, expiresAt: now + RECENT_MS });
    }
    return result;
  })();

  if (!cookieKey) return run;

  inFlight.set(lockKey, run);
  try {
    return await run;
  } finally {
    inFlight.delete(lockKey);
  }
}

export default async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return applySecurityHeaders(NextResponse.next({ request }), request.nextUrl.pathname);
  }

  const staySignedIn = staySignedInFromCookie(
    request.cookies.get(STAY_SIGNED_IN_COOKIE)?.value,
  );
  const secure = isHttpsRequest(
    request.nextUrl.protocol,
    request.headers.get("x-forwarded-proto"),
  );
  const cookieKey = authCookieKey(request.cookies.getAll());
  const lockKey = `${staySignedIn ? "1" : "0"}|${cookieKey}`;

  const auth = await resolveAuth(request, lockKey, cookieKey, staySignedIn, secure);

  // New cookies must reach downstream server components as well as the browser.
  applyCookiesToRequest(request, auth.cookies);

  const pathname = request.nextUrl.pathname;
  const twoStepExempt =
    pathname === "/app/two-step" ||
    pathname.startsWith("/app/emergency") ||
    pathname.startsWith("/app/card");

  if (auth.user && pathname.startsWith("/app") && !twoStepExempt) {
    try {
      const { supabase } = createProxyClient(request, staySignedIn, secure, false);
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === "aal1" && aal.nextLevel === "aal2") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const verified = factors?.totp?.some((factor) => factor.status === "verified") ?? false;
        if (verified) {
          const redirectUrl = request.nextUrl.clone();
          redirectUrl.pathname = "/app/two-step";
          redirectUrl.search = "";
          const redirectResponse = NextResponse.redirect(redirectUrl);
          applyAuthToResponse(redirectResponse, auth);
          return applySecurityHeaders(redirectResponse, pathname);
        }
      }
    } catch {
      // If the MFA check cannot be reached, do not trap the owner outside the app.
    }
  }

  const response = NextResponse.next({ request });
  applyAuthToResponse(response, auth);
  return applySecurityHeaders(response, pathname);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
