import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { resumePath } from "@/lib/joining";

/*
 * Completes Google sign-in (authorisation code + PKCE) and keeps the session
 * in secure HTTP-only cookies. New owners go to the consent screen; returning
 * owners (a consent already on record) go to /app.
 */
export async function GET(request: Request) {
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

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL("/signin?problem=failed&reason=callback", origin));
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.redirect(new URL("/signin?problem=failed&reason=callback", origin));
    }

    // Returning owners have a consent on record. Until the database migration
    // exists, the check answers "no" and everyone goes to consent first.
    let returning = false;
    try {
      const { data, error: rpcError } = await supabase.rpc("has_consented");
      if (!rpcError && data === true) returning = true;
    } catch {
      returning = false;
    }

    if (!returning) return NextResponse.redirect(new URL("/consent", origin));

    // Returning owners with joining unfinished pick up at the same step.
    const { data: profile } = await supabase
      .from("profiles")
      .select("profile_steps_completed")
      .maybeSingle();
    const resume = resumePath(profile?.profile_steps_completed as string[] | null | undefined);
    return NextResponse.redirect(new URL(resume ?? "/app", origin));
  } catch {
    return NextResponse.redirect(new URL("/signin?problem=failed&reason=callback", origin));
  }
}
