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

export type CardFreshness = { lastUpdatedAt: string | null };

export async function getMyCardFreshness(): Promise<CardFreshness> {
  const supabase = await createClient();
  const [profile, sharing, identity] = await Promise.all([
    supabase.from("profiles").select("updated_at").maybeSingle(),
    supabase.from("sharing_choices").select("updated_at").maybeSingle(),
    supabase.from("identities").select("updated_at").maybeSingle(),
  ]);
  const dates = [profile.data?.updated_at, sharing.data?.updated_at, identity.data?.updated_at]
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  return { lastUpdatedAt: dates[dates.length - 1] ?? null };
}
