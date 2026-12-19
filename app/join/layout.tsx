import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/* Joining needs a signed-in owner who has agreed to the consent wording. */
export default async function JoinLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/signin");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: consented } = await supabase.rpc("has_consented");
  if (consented !== true) redirect("/consent");

  return children;
}
