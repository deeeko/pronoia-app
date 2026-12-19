"use server";

import { revalidatePath } from "next/cache";
import {
  isResponderCardToken,
  normaliseResponderCode,
  type ResponderRecord,
} from "@/engine/responder";
import { decryptResponderRecord } from "@/lib/crypto/records";
import { createClient } from "@/lib/supabase/server";

export type RedeemResponderCodeResult =
  | { ok: true; status: "ok"; record: ResponderRecord }
  | { ok: true; status: "wrong" | "locked" | "expired" }
  | { ok: false; error: string };

const CHECK_ERROR = "The code couldn't be checked. Check your connection and try again.";

export async function redeemResponderCode(
  token: string,
  code: string,
): Promise<RedeemResponderCodeResult> {
  const cleanToken = typeof token === "string" ? token.trim().toLowerCase() : "";
  const clean = normaliseResponderCode(typeof code === "string" ? code : "");
  if (!isResponderCardToken(cleanToken) || clean.length !== 6) {
    return { ok: true, status: "wrong" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("redeem_responder_code", {
    p_token: cleanToken,
    p_code: clean,
  });
  if (error || !data) return { ok: false, error: CHECK_ERROR };

  const row = data as { status?: unknown; record?: unknown };
  if (row.status === "ok" && row.record && typeof row.record === "object") {
    revalidatePath("/app/timeline");
    return {
      ok: true,
      status: "ok",
      record: decryptResponderRecord(row.record as ResponderRecord),
    };
  }
  if (row.status === "wrong" || row.status === "locked" || row.status === "expired") {
    return { ok: true, status: row.status };
  }
  return { ok: false, error: CHECK_ERROR };
}
