import type { SecurityEventDraft, SecurityEventKind } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

export type TwoStepStatus = {
  enabled: boolean;
  factor: { id: string; friendlyName: string; createdAt: string } | null;
  currentLevel: string | null;
  nextLevel: string | null;
};

export type RecoveryCodeSummary = {
  total: number;
  remaining: number;
};

export type SecurityEventEntry = {
  id: string;
  kind: SecurityEventKind;
  detail: string | null;
  createdAt: string;
};

export async function getMyTwoStepStatus(): Promise<TwoStepStatus> {
  const supabase = await createClient();
  let factor: TwoStepStatus["factor"] = null;
  try {
    const { data } = await supabase.auth.mfa.listFactors();
    const verified =
      data?.totp?.find((item) => item.status === "verified") ??
      data?.all?.find((item) => item.factor_type === "totp" && item.status === "verified");
    if (verified) {
      factor = {
        id: verified.id,
        friendlyName: verified.friendly_name ?? "Authenticator app",
        createdAt: verified.created_at,
      };
    }
  } catch {
    factor = null;
  }
  let currentLevel: string | null = null;
  let nextLevel: string | null = null;
  try {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    currentLevel = data?.currentLevel ?? null;
    nextLevel = data?.nextLevel ?? null;
  } catch {
    currentLevel = null;
    nextLevel = null;
  }
  return { enabled: Boolean(factor), factor, currentLevel, nextLevel };
}

export async function getMyRecoveryCodeSummary(): Promise<RecoveryCodeSummary> {
  const supabase = await createClient();
  const { data } = await supabase.from("recovery_codes").select("used_at");
  const rows = (data as { used_at: string | null }[] | null) ?? [];
  return {
    total: rows.length,
    remaining: rows.filter((row) => !row.used_at).length,
  };
}

type SecurityEventRow = {
  id: string;
  kind: string;
  detail: string | null;
  created_at: string;
};

export async function recordSecurityEvent(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
  event: SecurityEventDraft,
): Promise<boolean> {
  const { error } = await supabase.from("security_events").insert({
    owner_id: ownerId,
    kind: event.kind,
    detail: event.detail,
  });
  if (error) {
    console.error("[security-events] insert failed", {
      code: error.code ?? "unknown",
    });
    return false;
  }
  return true;
}

export async function getMySecurityEvents(limit = 50): Promise<SecurityEventEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("security_events")
    .select("id, kind, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data as SecurityEventRow[] | null) ?? []).map((row) => ({
    id: row.id,
    kind: row.kind as SecurityEventKind,
    detail: row.detail,
    createdAt: row.created_at,
  }));
}
