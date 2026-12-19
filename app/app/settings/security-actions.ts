"use server";

import { revalidatePath } from "next/cache";
import { recordSecurityEvent } from "@/lib/data/security";
import {
  generateRecoveryCodes,
  normaliseRecoveryCode,
  recoveryCodeUsedEvent,
  recoveryCodesReplacedEvent,
  signedOutEverywhereEvent,
  twoStepOffEvent,
  twoStepOnEvent,
  verifyRecoveryCode,
} from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to continue.";
const TWO_STEP_ON_ERROR = "Two-step couldn't be turned on. Try again.";
const TWO_STEP_OFF_ERROR = "Two-step couldn't be turned off. Try again.";
const RECOVERY_ERROR = "New recovery codes weren't made. Try again.";
const SIGN_OUT_ERROR = "Couldn't sign out everywhere. Check your connection and try again.";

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

function revalidateSecurity() {
  revalidatePath("/app/settings");
  revalidatePath("/app/settings/security");
  revalidatePath("/app/settings/security/two-step");
  revalidatePath("/app/settings/security/idle-lock");
  revalidatePath("/app/settings/security/activity");
  revalidatePath("/app/settings/privacy");
  revalidatePath("/app");
}

async function verifiedTotp(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<{ id: string; friendlyName: string } | null> {
  try {
    const { data } = await supabase.auth.mfa.listFactors();
    const factor = data?.totp?.find((item) => item.status === "verified");
    return factor
      ? { id: factor.id, friendlyName: factor.friendly_name ?? "Authenticator app" }
      : null;
  } catch {
    return null;
  }
}

async function markOldCodesUsed(
  supabase: Awaited<ReturnType<typeof createClient>>,
  personId: string,
) {
  await supabase
    .from("recovery_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("owner_id", personId)
    .is("used_at", null);
}

async function writeNewCodes(
  supabase: Awaited<ReturnType<typeof createClient>>,
  personId: string,
): Promise<{ ok: true; codes: string[] } | { ok: false; error: string }> {
  const { codes, hashes } = await generateRecoveryCodes();
  await markOldCodesUsed(supabase, personId);
  const { error } = await supabase
    .from("recovery_codes")
    .insert(hashes.map((code_hash) => ({ owner_id: personId, code_hash })));
  if (error) return { ok: false, error: RECOVERY_ERROR };
  return { ok: true, codes };
}

export async function recordTwoStepOn(): Promise<
  { ok: true; codes: string[] } | { ok: false; error: string }
> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const factor = await verifiedTotp(me.supabase);
  if (!factor) return { ok: false, error: TWO_STEP_ON_ERROR };

  const codesResult = await writeNewCodes(me.supabase, me.personId);
  if (!codesResult.ok) return codesResult;

  const logged = await recordSecurityEvent(
    me.supabase,
    me.personId,
    twoStepOnEvent(factor.friendlyName),
  );
  if (!logged) return { ok: false, error: TWO_STEP_ON_ERROR };

  revalidateSecurity();
  return { ok: true, codes: codesResult.codes };
}

export async function regenerateRecoveryCodes(): Promise<
  { ok: true; codes: string[] } | { ok: false; error: string }
> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const factor = await verifiedTotp(me.supabase);
  if (!factor) return { ok: false, error: "Two-step is not on." };
  const { data: aal } = await me.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") {
    return { ok: false, error: "Finish two-step sign-in first." };
  }

  const codesResult = await writeNewCodes(me.supabase, me.personId);
  if (!codesResult.ok) return codesResult;

  const logged = await recordSecurityEvent(
    me.supabase,
    me.personId,
    recoveryCodesReplacedEvent(),
  );
  if (!logged) return { ok: false, error: RECOVERY_ERROR };

  revalidateSecurity();
  return { ok: true, codes: codesResult.codes };
}

export async function turnOffTwoStep(
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof code !== "string" || !/^\d{6}$/.test(code.trim())) {
    return { ok: false, error: "Enter the six-digit code from your authenticator app." };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const factor = await verifiedTotp(me.supabase);
  if (!factor) return { ok: false, error: "Two-step is not on." };

  const { error: verifyError } = await me.supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: code.trim(),
  });
  if (verifyError) {
    return { ok: false, error: "That code didn't work. Check the code and try again." };
  }

  const { error: unenrollError } = await me.supabase.auth.mfa.unenroll({ factorId: factor.id });
  if (unenrollError) return { ok: false, error: TWO_STEP_OFF_ERROR };

  await markOldCodesUsed(me.supabase, me.personId);
  const logged = await recordSecurityEvent(me.supabase, me.personId, twoStepOffEvent());
  if (!logged) return { ok: false, error: TWO_STEP_OFF_ERROR };

  revalidateSecurity();
  return { ok: true };
}

export async function useRecoveryCode(
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const normalised = normaliseRecoveryCode(typeof code === "string" ? code : "");
  if (normalised.length < 6 || normalised.length > 20) {
    return { ok: false, error: "Enter a recovery code." };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { data } = await me.supabase
    .from("recovery_codes")
    .select("id, code_hash")
    .is("used_at", null);
  const rows = (data as { id: string; code_hash: string }[] | null) ?? [];
  let match: { id: string; code_hash: string } | null = null;
  for (const row of rows) {
    if (await verifyRecoveryCode(normalised, row.code_hash)) {
      match = row;
      break;
    }
  }
  if (!match) {
    return { ok: false, error: "That recovery code didn't work or was already used." };
  }

  const { error: useError } = await me.supabase
    .from("recovery_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("id", match.id);
  if (useError) return { ok: false, error: "That recovery code couldn't be marked used. Try again." };

  const logged = await recordSecurityEvent(me.supabase, me.personId, recoveryCodeUsedEvent());
  if (!logged) return { ok: false, error: "That recovery code couldn't be recorded. Try again." };

  revalidateSecurity();
  return { ok: true };
}

export async function signOutEverywhere(): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  await recordSecurityEvent(me.supabase, me.personId, signedOutEverywhereEvent());

  try {
    const { error } = await me.supabase.auth.signOut({ scope: "global" });
    if (error) return { ok: false, error: SIGN_OUT_ERROR };
  } catch {
    return { ok: false, error: SIGN_OUT_ERROR };
  }
  return { ok: true };
}
