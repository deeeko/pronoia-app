"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CONSENT_KIND, CONSENT_WORDING_VERSION } from "@/lib/consent";
import { stepPath } from "@/lib/joining";

/*
 * Saves the owner's agreement: one consents row with the wording version and
 * the region, written by the database trigger to the timeline in the same
 * transaction. Then goes to joining step 1.
 */
export async function agreeToConsent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: already } = await supabase.rpc("has_consented");
  if (already !== true) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("person_id, home_country")
      .maybeSingle();
    if (profile?.person_id) {
      await supabase.from("consents").insert({
        owner_id: profile.person_id,
        kind: CONSENT_KIND,
        wording_version: CONSENT_WORDING_VERSION,
        region: profile.home_country ?? null,
      });
    }
  }

  redirect(stepPath(1));
}
