import { NextResponse, type NextRequest } from "next/server";
import { createRouteClient } from "@/lib/supabase/route";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { resumePath } from "@/lib/joining";
import { signedInEvent } from "@/lib/security";

/*
 * Completes Google sign-in (authorisation code + PKCE) and keeps the session
 * in secure cookies. Cookies follow the Stay signed in choice: 30 days when on,
 * session cookies when off. New owners go to the consent screen; returning
 * owners (a consent already on record) go to /app.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    const problem = oauthError === "access_denied" ? "cancelled" : "failed";
    return NextResponse.redirect(new URL(`/signin?problem=${problem}`, origin));
  }
  if (!code || !isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/signin?problem=failed&reason=callback", origin));
  }

  const route = createRouteClient(request);
  const redirectTo = (path: string) =>
    route.applyTo(NextResponse.redirect(new URL(path, origin)));

  try {
    const { error } = await route.supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return redirectTo("/signin?problem=failed&reason=callback");
    }

    const {
      data: { user },
    } = await route.supabase.auth.getUser();
    if (!user) {
      return redirectTo("/signin?problem=failed&reason=callback");
    }

    try {
      const { data: profile } = await route.supabase
        .from("profiles")
        .select("person_id")
        .maybeSingle();
      if (profile?.person_id) {
        const event = signedInEvent();
        await route.supabase.from("security_events").insert({
          owner_id: profile.person_id,
          kind: event.kind,
          detail: event.detail,
        });
      }
    } catch {
      // A failed security log never blocks a sign-in.
    }

    // Returning owners have a consent on record. Until the database migration
    // exists, the check answers "no" and everyone goes to consent first.
    let returning = false;
    try {
      const { data, error: rpcError } = await route.supabase.rpc("has_consented");
      if (!rpcError && data === true) returning = true;
    } catch {
      returning = false;
    }

    if (!returning) return redirectTo("/consent");

    // Returning owners with joining unfinished pick up at the same step.
    const { data: profile } = await route.supabase
      .from("profiles")
      .select("profile_steps_completed")
      .maybeSingle();
    const resume = resumePath(profile?.profile_steps_completed as string[] | null | undefined);
    return redirectTo(resume ?? "/app");
  } catch {
    return redirectTo("/signin?problem=failed&reason=callback");
  }
}
