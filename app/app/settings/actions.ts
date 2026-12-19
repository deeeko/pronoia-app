"use server";

import { revalidatePath } from "next/cache";
import {
  clampVoiceSpeed,
  isGoal,
  isSpokenReplies,
  isUnitBody,
  isUnitDistance,
  isUnitLab,
  isUnitTemperature,
  type SettingsPatch,
} from "@/lib/settings";
import { GLOBAL_PACK, PACKS } from "@/lib/regions";
import { recordSecurityEvent } from "@/lib/data/security";
import { cardContactChangedEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

export type SaveResult = { ok: true } | { ok: false; error: string };

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to save your settings.";
const SAVE_ERROR = "That setting wasn't saved. Check your connection and try again.";
const COUNTRY_ERROR = "Choose a country from the list.";
const SPEED_ERROR = "Voice speed must be between 0.5 and 2.";
const CONTACT_ERROR = "Choose one of your contacts.";
const TWO_STEP_ERROR = "Turn on two-step verification first.";
const TWO_STEP_SIGN_IN_ERROR = "Finish two-step sign-in first.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COUNTRY_CODES = new Set([...PACKS.map((pack) => pack.code), GLOBAL_PACK.code]);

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

async function twoStepGate(
  me: NonNullable<Awaited<ReturnType<typeof owner>>>,
): Promise<string | null> {
  try {
    const { data: factors } = await me.supabase.auth.mfa.listFactors();
    const enabled = factors?.totp?.some((factor) => factor.status === "verified") ?? false;
    if (!enabled) return TWO_STEP_ERROR;
    const { data: aal } = await me.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") return TWO_STEP_SIGN_IN_ERROR;
    return null;
  } catch {
    return TWO_STEP_ERROR;
  }
}

function revalidateSettings() {
  revalidatePath("/app/settings");
  revalidatePath("/app/settings/voice");
  revalidatePath("/app/settings/region");
  revalidatePath("/app/settings/daily");
  revalidatePath("/app/settings/about");
  revalidatePath("/app/settings/privacy");
  revalidatePath("/app/settings/emergency");
  revalidatePath("/app/settings/security");
  revalidatePath("/app/settings/security/two-step");
  revalidatePath("/app/settings/security/idle-lock");
  revalidatePath("/app/settings/security/activity");
  revalidatePath("/app/card");
  revalidatePath("/app");
}

export async function saveSettings(patch: SettingsPatch): Promise<SaveResult> {
  if (!patch || typeof patch !== "object") return { ok: false, error: SAVE_ERROR };

  const row: Record<string, unknown> = {};
  let checkContactId: string | null | undefined = undefined;

  if ("spokenReplies" in patch) {
    if (!isSpokenReplies(patch.spokenReplies)) return { ok: false, error: SAVE_ERROR };
    row.spoken_replies = patch.spokenReplies;
  }
  if ("voiceSpeed" in patch) {
    const value = Number(patch.voiceSpeed);
    if (!Number.isFinite(value) || value < 0.5 || value > 2) {
      return { ok: false, error: SPEED_ERROR };
    }
    row.voice_speed = clampVoiceSpeed(value);
  }
  if ("listening" in patch) {
    if (typeof patch.listening !== "boolean") return { ok: false, error: SAVE_ERROR };
    row.listening = patch.listening;
  }
  if ("currentCountry" in patch) {
    const value = patch.currentCountry;
    if (value === null || value === "") {
      row.current_country = null;
    } else if (typeof value === "string" && COUNTRY_CODES.has(value.toUpperCase())) {
      row.current_country = value.toUpperCase();
    } else {
      return { ok: false, error: COUNTRY_ERROR };
    }
  }
  if ("unitLab" in patch) {
    if (!isUnitLab(patch.unitLab)) return { ok: false, error: SAVE_ERROR };
    row.unit_lab = patch.unitLab;
  }
  if ("unitBody" in patch) {
    if (!isUnitBody(patch.unitBody)) return { ok: false, error: SAVE_ERROR };
    row.unit_body = patch.unitBody;
  }
  if ("unitDistance" in patch) {
    if (!isUnitDistance(patch.unitDistance)) return { ok: false, error: SAVE_ERROR };
    row.unit_distance = patch.unitDistance;
  }
  if ("unitTemperature" in patch) {
    if (!isUnitTemperature(patch.unitTemperature)) return { ok: false, error: SAVE_ERROR };
    row.unit_temperature = patch.unitTemperature;
  }
  if ("goal" in patch) {
    if (!isGoal(patch.goal)) return { ok: false, error: SAVE_ERROR };
    row.goal = patch.goal;
  }
  for (const key of [
    "oneAction",
    "reminderRecovery",
    "reminderEssentials",
    "reminderCard",
    "showContactOnCard",
    "aloneCheckIn",
    "idleLock",
  ] as const) {
    if (key in patch) {
      if (typeof patch[key] !== "boolean") return { ok: false, error: SAVE_ERROR };
      const column =
        key === "oneAction"
          ? "one_action"
          : key === "reminderRecovery"
            ? "reminder_recovery"
            : key === "reminderEssentials"
              ? "reminder_essentials"
              : key === "reminderCard"
                ? "reminder_card"
                : key === "showContactOnCard"
                  ? "show_contact_on_card"
                  : key === "aloneCheckIn"
                    ? "alone_check_in"
                    : "idle_lock";
      row[column] = patch[key];
    }
  }
  if ("idleLockMinutes" in patch) {
    const value = Number(patch.idleLockMinutes);
    if (!Number.isFinite(value) || value < 1 || value > 120) {
      return { ok: false, error: "Enter minutes from 1 to 120." };
    }
    row.idle_lock_minutes = Math.round(value);
  }
  if ("cardContactId" in patch) {
    const value = patch.cardContactId;
    if (value === null || value === "") {
      row.card_contact_id = null;
      checkContactId = null;
    } else if (typeof value === "string" && UUID_RE.test(value)) {
      row.card_contact_id = value;
      checkContactId = value;
    } else {
      return { ok: false, error: CONTACT_ERROR };
    }
  }

  if (Object.keys(row).length === 0) return { ok: true };

  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  if ("showContactOnCard" in patch || "cardContactId" in patch) {
    const gate = await twoStepGate(me);
    if (gate) return { ok: false, error: gate };
  }

  if (checkContactId) {
    const { data: contact } = await me.supabase
      .from("emergency_contacts")
      .select("id")
      .eq("id", checkContactId)
      .maybeSingle();
    if (!contact) return { ok: false, error: CONTACT_ERROR };
  }

  const { error } = await me.supabase
    .from("person_settings")
    .upsert({ person_id: me.personId, ...row }, { onConflict: "person_id" });
  if (error) return { ok: false, error: SAVE_ERROR };

  if ("showContactOnCard" in patch) {
    const logged = await recordSecurityEvent(
      me.supabase,
      me.personId,
      cardContactChangedEvent(patch.showContactOnCard === true),
    );
    if (!logged) return { ok: false, error: SAVE_ERROR };
  }

  revalidateSettings();
  return { ok: true };
}

export async function saveHomeCountry(code: string): Promise<SaveResult> {
  if (typeof code !== "string" || !COUNTRY_CODES.has(code.toUpperCase())) {
    return { ok: false, error: COUNTRY_ERROR };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { error } = await me.supabase
    .from("profiles")
    .update({ home_country: code.toUpperCase() })
    .eq("person_id", me.personId);
  if (error) return { ok: false, error: SAVE_ERROR };

  revalidateSettings();
  return { ok: true };
}
