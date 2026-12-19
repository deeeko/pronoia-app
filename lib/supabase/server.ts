import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { SERVER_AUTH_OPTIONS, supabaseAnonKey, supabaseUrl } from "./config";
import {
  STAY_SIGNED_IN_COOKIE,
  applyStayPolicy,
  isHttpsRequest,
  staySignedInFromCookie,
} from "@/lib/session";

/*
 * Server Supabase client (Server Components, Route Handlers, Server Actions).
 * The session is read from and written to cookies. Cookie lifetime follows the
 * Stay signed in choice. In Server Components setAll cannot write, so the proxy
 * handles refreshes there.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const staySignedIn = staySignedInFromCookie(
    cookieStore.get(STAY_SIGNED_IN_COOKIE)?.value,
  );
  let secure = false;
  try {
    const headerStore = await headers();
    secure = isHttpsRequest(null, headerStore.get("x-forwarded-proto"));
  } catch {
    secure = false;
  }

  return createServerClient(supabaseUrl(), supabaseAnonKey(), {
    auth: SERVER_AUTH_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, applyStayPolicy(options, staySignedIn, secure)),
          );
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}
