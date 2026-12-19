import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signedOutOnDeviceEvent } from "@/lib/security";

/* Signs the owner out of Supabase (clears the session cookies) and returns to /signin. */
export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: profile } = await supabase.from("profiles").select("person_id").maybeSingle();
      if (profile?.person_id) {
        const event = signedOutOnDeviceEvent();
        await supabase.from("security_events").insert({
          owner_id: profile.person_id,
          kind: event.kind,
          detail: event.detail,
        });
      }
      await supabase.auth.signOut();
    } catch {
      /* already signed out or unreachable: still send them to sign in */
    }
  }
  return NextResponse.redirect(new URL("/signin", request.url), { status: 303 });
}
