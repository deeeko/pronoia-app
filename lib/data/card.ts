import { createClient } from "@/lib/supabase/server";
import { NO_SHARING, SHARE_COLUMNS, SHARE_KEYS, type SharingChoices } from "@/lib/card";

/*
 * The owner's sharing ticks and active emergency card. Row-level security limits
 * every query to the signed-in person's rows, so no owner filter is needed here.
 */
export async function getMySharing(): Promise<SharingChoices> {
  const supabase = await createClient();
  const { data } = await supabase.from("sharing_choices").select(Object.values(SHARE_COLUMNS).join(", ")).maybeSingle();
  if (!data) return { ...NO_SHARING };
  const row = data as unknown as Record<string, unknown>;
  const ticks = { ...NO_SHARING };
  for (const key of SHARE_KEYS) ticks[key] = row[SHARE_COLUMNS[key]] === true;
  return ticks;
}

export type ActiveCard = { publicToken: string; createdAt: string };

export async function getMyActiveCard(): Promise<ActiveCard | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("emergency_cards")
    .select("public_token, created_at")
    .is("revoked_at", null)
    .maybeSingle();
  if (!data) return null;
  return { publicToken: data.public_token as string, createdAt: data.created_at as string };
}
