import { isCardVisibility } from "@/lib/card-access";
import {
  DEFAULT_PERSON_SETTINGS,
  clampVoiceSpeed,
  isGoal,
  isSpokenReplies,
  isUnitBody,
  isUnitDistance,
  isUnitLab,
  isUnitTemperature,
  type PersonSettings,
} from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

/*
 * Reads for the owner's own settings. Row-level security limits every query to
 * the signed-in person's row, so no owner filter is needed here.
 */
type SettingsRow = {
  spoken_replies: string;
  voice_speed: number | string;
  listening: boolean;
  current_country: string | null;
  unit_lab: string;
  unit_body: string;
  unit_distance: string;
  unit_temperature: string;
  goal: string;
  one_action: boolean;
  reminder_recovery: boolean;
  reminder_essentials: boolean;
  reminder_card: boolean;
  show_contact_on_card: boolean;
  card_contact_id: string | null;
  card_visibility: string;
  alone_check_in: boolean;
  idle_lock: boolean;
  idle_lock_minutes: number | string;
};

export function personSettingsFromRow(row: Partial<SettingsRow> | null | undefined): PersonSettings {
  if (!row) return DEFAULT_PERSON_SETTINGS;
  const speed = Number(row.voice_speed);
  return {
    spokenReplies: isSpokenReplies(row.spoken_replies)
      ? row.spoken_replies
      : DEFAULT_PERSON_SETTINGS.spokenReplies,
    voiceSpeed: Number.isFinite(speed)
      ? clampVoiceSpeed(speed)
      : DEFAULT_PERSON_SETTINGS.voiceSpeed,
    listening: row.listening === true,
    currentCountry:
      typeof row.current_country === "string" && row.current_country.trim()
        ? row.current_country.trim().toUpperCase()
        : null,
    unitLab: isUnitLab(row.unit_lab) ? row.unit_lab : DEFAULT_PERSON_SETTINGS.unitLab,
    unitBody: isUnitBody(row.unit_body) ? row.unit_body : DEFAULT_PERSON_SETTINGS.unitBody,
    unitDistance: isUnitDistance(row.unit_distance)
      ? row.unit_distance
      : DEFAULT_PERSON_SETTINGS.unitDistance,
    unitTemperature: isUnitTemperature(row.unit_temperature)
      ? row.unit_temperature
      : DEFAULT_PERSON_SETTINGS.unitTemperature,
    goal: isGoal(row.goal) ? row.goal : DEFAULT_PERSON_SETTINGS.goal,
    oneAction: row.one_action !== false,
    reminderRecovery: row.reminder_recovery !== false,
    reminderEssentials: row.reminder_essentials !== false,
    reminderCard: row.reminder_card !== false,
    showContactOnCard: row.show_contact_on_card === true,
    cardContactId:
      typeof row.card_contact_id === "string" && row.card_contact_id.length > 0
        ? row.card_contact_id
        : null,
    cardVisibility: isCardVisibility(row.card_visibility)
      ? row.card_visibility
      : DEFAULT_PERSON_SETTINGS.cardVisibility,
    aloneCheckIn: row.alone_check_in === true,
    idleLock: row.idle_lock === true,
    idleLockMinutes: (() => {
      const value = Number(row.idle_lock_minutes);
      if (!Number.isFinite(value)) return DEFAULT_PERSON_SETTINGS.idleLockMinutes;
      return Math.min(120, Math.max(1, Math.round(value)));
    })(),
  };
}

export async function getMySettings(): Promise<PersonSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("person_settings")
    .select(
      "spoken_replies, voice_speed, listening, current_country, unit_lab, unit_body, unit_distance, unit_temperature, goal, one_action, reminder_recovery, reminder_essentials, reminder_card, show_contact_on_card, card_contact_id, card_visibility, alone_check_in, idle_lock, idle_lock_minutes",
    )
    .maybeSingle();
  return personSettingsFromRow((data as Partial<SettingsRow> | null) ?? null);
}
