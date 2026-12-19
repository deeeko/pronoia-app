import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConsentContent } from "@/components/ui/consent-content";
import { ConsentForm } from "@/components/ui/consent-form";
import { JoinShell } from "@/components/ui/join-shell";
import { getMyProfile, localNumberFor } from "@/lib/data/profile";
import { completedSteps } from "@/lib/joining";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Before you start A Pronoia",
  robots: { index: false, follow: false },
};

/*
 * Consent for a signed-in owner. It stays readable after agreeing, so Back from
 * step 1 lands here; agreeing again changes nothing and goes on to step 1.
 */
export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  if (!isSupabaseConfigured()) redirect("/signin");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const params = await searchParams;
  const age = Array.isArray(params.age) ? params.age[0] : params.age;
  const profile = await getMyProfile();

  return (
    <JoinShell
      title="Before you start"
      lead="Two minutes now. The rest whenever you like."
      completed={completedSteps(profile?.profile_steps_completed)}
      localNumber={localNumberFor(profile?.home_country)}
      footer={<ConsentForm ageError={age === "1"} />}
    >
      <ConsentContent />
    </JoinShell>
  );
}
