import type { CookieOptions } from "@supabase/ssr";

/*
 * Stay signed in on this device. The preference lives in a small first-party
 * cookie so the auth callback and the proxy can choose the auth cookie lifetime.
 * On by default; "0" means session cookies only.
 */
export const STAY_SIGNED_IN_COOKIE = "pronoia_stay_signed_in";
export const STAY_SIGNED_IN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const STAY_SIGNED_IN_PREFERENCE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;
export const AUTH_COOKIE_RE = /^sb-.*-auth-token(\.\d+)?$/;

export type SessionCookie = {
  name: string;
  value: string;
};

export type AuthCacheEntry<T> = {
  result: T;
  resultCookieKey: string;
  expiresAt: number;
};

export type AuthCookieSession = {
  accessToken: string | null;
  expiresAt: number | null;
};

function decodeBase64UrlText(input: string): string | null {
  try {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function jwtExpirySeconds(token: string): number | null {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const payload = decodeBase64UrlText(parts[1]);
  if (!payload) return null;
  try {
    const data = JSON.parse(payload) as { exp?: unknown };
    return typeof data.exp === "number" && Number.isFinite(data.exp) ? data.exp : null;
  } catch {
    return null;
  }
}

/* Read the session expiry locally from the base64url auth cookie, without verifying. */
export function readAuthCookieSession(
  cookies: readonly SessionCookie[],
): AuthCookieSession | null {
  const authCookies = cookies.filter(({ name }) => AUTH_COOKIE_RE.test(name));
  if (authCookies.length === 0) return null;
  const baseName = authCookies
    .map(({ name }) => name.replace(/\.\d+$/, ""))
    .sort()[0];
  if (!baseName) return null;
  const byName = new Map(authCookies.map(({ name, value }) => [name, value]));
  let raw = byName.get(baseName) ?? "";
  if (!raw) {
    for (let i = 0; ; i += 1) {
      const part = byName.get(`${baseName}.${i}`);
      if (part === undefined) break;
      raw += part;
    }
  }
  if (!raw) return null;
  const decoded = raw.startsWith("base64-")
    ? decodeBase64UrlText(raw.slice("base64-".length))
    : raw;
  if (!decoded) return null;
  let data: unknown;
  try {
    data = JSON.parse(decoded);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const accessToken =
    typeof record.access_token === "string" ? record.access_token : null;
  const storedExpiry =
    typeof record.expires_at === "number" && Number.isFinite(record.expires_at)
      ? record.expires_at
      : null;
  const jwtExpiry = accessToken ? jwtExpirySeconds(accessToken) : null;
  return { accessToken, expiresAt: jwtExpiry ?? storedExpiry };
}

/* True when the access token is still valid for more than the safety margin. */
export function shouldSkipAuthRefresh(
  cookies: readonly SessionCookie[],
  nowMs = Date.now(),
  marginMs = 60_000,
): boolean {
  const session = readAuthCookieSession(cookies);
  if (!session?.accessToken || session.expiresAt === null) return false;
  return session.expiresAt * 1000 - nowMs > marginMs;
}

/* Stable key for a set of auth cookies, including chunked .0/.1 cookies. */
export function authCookieKey(cookies: readonly SessionCookie[]): string {
  return cookies
    .filter(({ name, value }) => AUTH_COOKIE_RE.test(name) && value !== "")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, value }) => `${name}=${value}`)
    .join("|");
}

/*
 * When a newer refresh rotates the token that an older cached result points
 * to, update the older cache entries to the newer result too. An old-cookie
 * request then gets the latest cookies instead of stale rotated ones.
 */
export function advanceAuthCache<T>(
  entries: Map<string, AuthCacheEntry<T>>,
  oldCookieKey: string,
  result: T,
  newCookieKey: string,
  now: number,
  ttlMs: number,
): void {
  for (const [key, entry] of entries) {
    if (entry.resultCookieKey === oldCookieKey) {
      entries.set(key, {
        result,
        resultCookieKey: newCookieKey,
        expiresAt: now + ttlMs,
      });
    }
  }
}

export function isRefreshReuseError(code: string | null | undefined): boolean {
  const value = (code ?? "").toLowerCase();
  return (
    value.includes("invalid_grant") ||
    value.includes("refresh_token_already_used") ||
    value.includes("refresh_token_reused") ||
    value.includes("reuse")
  );
}

export function staySignedInFromCookie(value: string | null | undefined): boolean {
  return value !== "0";
}

export function isHttpsRequest(
  protocol: string | null | undefined,
  forwardedProto?: string | null,
): boolean {
  if (protocol === "https:") return true;
  const forwarded = (forwardedProto ?? "").split(",")[0]?.trim().toLowerCase();
  return forwarded === "https";
}

/*
 * Auth cookies: 30 days when Stay signed in is on, session cookies when off.
 * Removal cookies (maxAge 0) are left as removals so signing out still clears.
 */
export function applyStayPolicy(
  options: CookieOptions,
  staySignedIn: boolean,
  secure: boolean,
): CookieOptions {
  const base: CookieOptions = {
    ...options,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure,
  };

  if (options.maxAge === 0) return base;

  if (staySignedIn) {
    const next = { ...base, maxAge: STAY_SIGNED_IN_MAX_AGE_SECONDS };
    delete next.expires;
    return next;
  }

  const next = { ...base };
  delete next.maxAge;
  delete next.expires;
  return next;
}

export function stayPreferenceCookieValue(staySignedIn: boolean, secure: boolean): string {
  return `${STAY_SIGNED_IN_COOKIE}=${staySignedIn ? "1" : "0"}; Path=/; Max-Age=${STAY_SIGNED_IN_PREFERENCE_MAX_AGE_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}
