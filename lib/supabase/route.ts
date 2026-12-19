import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "./config";
import {
  STAY_SIGNED_IN_COOKIE,
  applyStayPolicy,
  isHttpsRequest,
  staySignedInFromCookie,
} from "@/lib/session";

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

/*
 * Supabase server client for Route Handlers (the auth callback). Cookies are
 * collected here and applied directly to the response that is returned, so the
 * Set-Cookie headers always reach the browser and follow the Stay signed in
 * choice (30 days on, session cookies off).
 */
export function createRouteClient(request: NextRequest) {
  const staySignedIn = staySignedInFromCookie(
    request.cookies.get(STAY_SIGNED_IN_COOKIE)?.value,
  );
  const secure = isHttpsRequest(
    request.nextUrl.protocol,
    request.headers.get("x-forwarded-proto"),
  );

  const pending = new Map<string, PendingCookie>();
  const headers: Record<string, string> = {};
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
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
        response = NextResponse.next({ request });
        pending.forEach((cookie) => {
          response.cookies.set(cookie.name, cookie.value, cookie.options);
        });
        if (responseHeaders) {
          Object.entries(responseHeaders).forEach(([key, value]) => {
            headers[key] = value;
            response.headers.set(key, value);
          });
        }
      },
    },
  });

  const applyTo = (target: NextResponse) => {
    pending.forEach((cookie) => {
      target.cookies.set(cookie.name, cookie.value, cookie.options);
    });
    Object.entries(headers).forEach(([key, value]) => target.headers.set(key, value));
    return target;
  };

  return { supabase, getResponse: () => response, applyTo };
}
