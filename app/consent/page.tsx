import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConsentContent } from "@/components/ui/consent-content";
import { ConsentForm } from "@/components/ui/consent-form";
import { JoinShell } from "@/components/ui/join-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Before you start · Pronoia",
};

export default async function ConsentPage() {
  if (!isSupabaseConfigured()) redirect("/signin");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: consented } = await supabase.rpc("has_consented");
  if (consented === true) redirect("/app");

  return (
    <JoinShell title="Before you start" footer={<ConsentForm />}>
      <ConsentContent />
    </JoinShell>
  );
}
