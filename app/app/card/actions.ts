"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cardUrl, printedMonth } from "@/lib/card";
import { recordSecurityEvent } from "@/lib/data/security";
import { cardMadeEvent, cardReplacedEvent } from "@/lib/security";
import { siteUrl } from "@/lib/site";

export type CardActionResult =
  | {
      ok: true;
      card: { publicToken: string; createdAt: string; printed: string; qrText: string };
    }
  | { ok: false; error: string };

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to keep your card.";
const NOT_CHANGED_ERROR = "Your card wasn't changed. Check your connection and try again.";
const NOT_MADE_ERROR = "Your card wasn't made. Check your connection and try again.";
const NO_ACTIVE_ERROR = "There is no active card to replace. Make a card first.";

type CardRow = { public_token: string; created_at: string };

function cardData(row: CardRow) {
  return {
    publicToken: row.public_token,
    createdAt: row.created_at,
    printed: printedMonth(row.created_at),
    qrText: cardUrl(siteUrl(), row.public_token),
  };
}

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("person_id").maybeSingle();
  if (!profile?.person_id) return null;
  return { supabase, personId: profile.person_id as string };
}

export async function makeMyCard(): Promise<CardActionResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { data: active, error: readError } = await me.supabase
    .from("emergency_cards")
    .select("public_token, created_at")
    .is("revoked_at", null)
    .maybeSingle();
  if (readError) return { ok: false, error: NOT_MADE_ERROR };
  if (active) {
    return { ok: true, card: cardData(active as CardRow) };
  }

  const { data: inserted, error: insertError } = await me.supabase
    .from("emergency_cards")
    .insert({ owner_id: me.personId })
    .select("public_token, created_at")
    .single();
  if (insertError || !inserted) return { ok: false, error: NOT_MADE_ERROR };

  await recordSecurityEvent(me.supabase, me.personId, cardMadeEvent());
  revalidatePath("/app/card");
  revalidatePath("/app");
  revalidatePath("/app/timeline");
  revalidatePath("/join/ready");
  return { ok: true, card: cardData(inserted as CardRow) };
}

export async function makeNewCode(): Promise<CardActionResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { data: active, error: readError } = await me.supabase
    .from("emergency_cards")
    .select("id")
    .is("revoked_at", null)
    .maybeSingle();
  if (readError) return { ok: false, error: NOT_CHANGED_ERROR };
  if (!active) return { ok: false, error: NO_ACTIVE_ERROR };

  const { data: revoked, error: revokeError } = await me.supabase
    .from("emergency_cards")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", active.id)
    .select("id")
    .maybeSingle();
  if (revokeError || !revoked) return { ok: false, error: NOT_CHANGED_ERROR };

  const { data: inserted, error: insertError } = await me.supabase
    .from("emergency_cards")
    .insert({ owner_id: me.personId })
    .select("public_token, created_at")
    .single();
  if (insertError || !inserted) {
    const { error: restoreError } = await me.supabase
      .from("emergency_cards")
      .update({ revoked_at: null })
      .eq("id", active.id);
    if (restoreError) {
      return {
        ok: false,
        error: "Your card wasn't changed, but the old code may have stopped working. Check your card and try again.",
      };
    }
    return { ok: false, error: NOT_CHANGED_ERROR };
  }

  await recordSecurityEvent(me.supabase, me.personId, cardReplacedEvent());
  revalidatePath("/app/card");
  revalidatePath("/app");
  revalidatePath("/app/timeline");
  revalidatePath("/join/ready");
  return { ok: true, card: cardData(inserted as CardRow) };
}
