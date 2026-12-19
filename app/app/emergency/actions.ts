"use server";

import { revalidatePath } from "next/cache";
import { formatPracticeTimelineDetail } from "@/engine/practice";
import { createClient } from "@/lib/supabase/server";

export type SavePracticeDrillResult = { ok: true } | { ok: false; error: string };

export type CreateResponderCodeResult =
  | { ok: true; code: string; expiresAt: string }
  | { ok: false; error: string };

export type VerifyResponderCodeResult =
  | {
      ok: true;
      status: "active" | "expired" | "locked" | "none";
      active: boolean;
      expiresAt: string | null;
      failedAttempts: number;
    }
  | { ok: false; error: string };

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to save your drill.";
const SAVE_ERROR = "This drill wasn't saved to your timeline. Check your connection and try again.";
const CODE_ERROR = "The paramedic code wasn't made. Check your connection and try again.";
const VERIFY_ERROR = "The paramedic code couldn't be checked. Check your connection and try again.";
const CHECK_LOG_ERROR = "This emergency check wasn't saved to your timeline.";

export async function savePracticeDrill(totalMs: number): Promise<SavePracticeDrillResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: SIGNED_OUT_ERROR };

  const { data: profile } = await supabase.from("profiles").select("person_id").maybeSingle();
  if (!profile?.person_id) return { ok: false, error: SIGNED_OUT_ERROR };

  const safeMs =
    typeof totalMs === "number" && Number.isFinite(totalMs) && totalMs >= 0
      ? Math.round(totalMs)
      : 0;

  const { error } = await supabase.from("timeline_events").insert({
    owner_id: profile.person_id as string,
    kind: "drill",
    summary: "Practice drill",
    detail: formatPracticeTimelineDetail(safeMs),
  });
  if (error) return { ok: false, error: SAVE_ERROR };

  revalidatePath("/app/timeline");
  return { ok: true };
}

export async function logEmergencyCheck(
  what: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("log_emergency_check", {
    p_what: typeof what === "string" ? what.trim().slice(0, 160) : "",
  });
  if (error || !data || typeof data !== "object") {
    return { ok: false, error: CHECK_LOG_ERROR };
  }
  const row = data as { status?: unknown };
  if (row.status !== "ok") return { ok: false, error: CHECK_LOG_ERROR };
  revalidatePath("/app/timeline");
  return { ok: true };
}

export async function createResponderCode(): Promise<CreateResponderCodeResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You're signed out. Sign in again to show a code." };

  const { data, error } = await supabase.rpc("create_responder_code");
  if (error || !data) return { ok: false, error: CODE_ERROR };

  const row = data as { code?: unknown; expires_at?: unknown };
  if (
    typeof row.code !== "string" ||
    !/^\d{6}$/.test(row.code) ||
    typeof row.expires_at !== "string"
  ) {
    return { ok: false, error: CODE_ERROR };
  }

  return { ok: true, code: row.code, expiresAt: row.expires_at };
}

export async function verifyResponderCodeStatus(): Promise<VerifyResponderCodeResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You're signed out. Sign in again to check the code." };

  const { data, error } = await supabase.rpc("verify_responder_code");
  if (error || !data) return { ok: false, error: VERIFY_ERROR };

  const row = data as {
    status?: unknown;
    active?: unknown;
    expires_at?: unknown;
    failed_attempts?: unknown;
  };
  const status = row.status;
  if (status !== "active" && status !== "expired" && status !== "locked" && status !== "none") {
    return { ok: false, error: VERIFY_ERROR };
  }

  return {
    ok: true,
    status,
    active: row.active === true,
    expiresAt: typeof row.expires_at === "string" ? row.expires_at : null,
    failedAttempts:
      typeof row.failed_attempts === "number" && Number.isFinite(row.failed_attempts)
        ? row.failed_attempts
        : 0,
  };
}
