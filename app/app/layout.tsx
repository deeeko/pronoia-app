import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandDefs } from "@/components/landing/brand-defs";
import { AppShell } from "@/components/ui/app-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Pronoia",
};

/*
 * Every /app page is protected: signed-out visitors go to /signin, and a
 * signed-in owner who has not yet agreed to the consent wording goes to /consent.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/signin");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: consented } = await supabase.rpc("has_consented");
  if (consented !== true) redirect("/consent");

  return (
    <>
      <BrandDefs />
      <AppShell>{children}</AppShell>
    </>
  );
}
