import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/*
 * Starts Google sign-in through Supabase Auth (PKCE). The teal dock button on
 * /signin links here. Google is asked for the basic profile and email only.
 */
export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/signin?problem=failed&reason=not-ready", request.url));
  }

  try {
    const supabase = await createClient();
    const origin = new URL(request.url).origin;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error || !data?.url) {
      return NextResponse.redirect(new URL("/signin?problem=failed&reason=oauth", request.url));
    }
    return NextResponse.redirect(data.url);
  } catch {
    return NextResponse.redirect(new URL("/signin?problem=failed&reason=oauth", request.url));
  }
}
