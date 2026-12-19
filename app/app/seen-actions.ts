"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SeenResult = { ok: true } | { ok: false; error: string };

const SEEN_ERROR = "That wasn't marked seen. Check your connection and try again.";

export async function markCardOpensSeen(): Promise<SeenResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_card_opens_seen");
  if (error || !data || typeof data !== "object") return { ok: false, error: SEEN_ERROR };
  const row = data as { status?: unknown };
  if (row.status !== "ok") return { ok: false, error: SEEN_ERROR };
  revalidatePath("/app");
  revalidatePath("/app/settings/privacy");
  return { ok: true };
}

export async function markTimelineSeen(upTo?: string | null): Promise<SeenResult> {
  const raw = typeof upTo === "string" ? upTo.trim() : "";
  if (raw && Number.isNaN(Date.parse(raw))) return { ok: false, error: SEEN_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_timeline_seen", {
    p_up_to: raw || null,
  });
  if (error || !data || typeof data !== "object") return { ok: false, error: SEEN_ERROR };
  const row = data as { status?: unknown };
  if (row.status !== "ok") return { ok: false, error: SEEN_ERROR };
  revalidatePath("/app");
  revalidatePath("/app/timeline");
  return { ok: true };
}
