import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/* Signs the owner out of Supabase (clears the session cookies) and returns to /signin. */
export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      /* already signed out or unreachable: still send them to sign in */
    }
  }
  return NextResponse.redirect(new URL("/signin", request.url), { status: 303 });
}
