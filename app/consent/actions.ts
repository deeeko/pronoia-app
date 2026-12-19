"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CONSENT_KIND, CONSENT_WORDING_VERSION } from "@/lib/consent";
import { stepPath } from "@/lib/joining";

/*
 * Saves the owner's agreement: one consents row with the wording version and
 * the region, written by the database trigger to the timeline in the same
 * transaction. Then goes to joining step 1.
 */
export async function agreeToConsent(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");
  if (formData.get("adult") !== "on") redirect("/consent?age=1");

  const { data: already } = await supabase.rpc("has_consented");
  if (already !== true) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("person_id, home_country")
      .maybeSingle();
    if (profile?.person_id) {
      const { error } = await supabase.from("consents").upsert(
        {
          owner_id: profile.person_id,
          kind: CONSENT_KIND,
          wording_version: CONSENT_WORDING_VERSION,
          region: profile.home_country ?? null,
          agreed_at: new Date().toISOString(),
          withdrawn_at: null,
        },
        { onConflict: "owner_id,kind" },
      );
      if (!error) revalidatePath("/app/timeline");
    }
  }

  redirect(stepPath(1));
}
