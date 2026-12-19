/*
 * Settings shared by the settings screens, the emergency voice and the tests.
 * Pure helpers and fixed choices: no network, no database.
 */
import type { CardVisibility } from "./card-access";

export const SPOKEN_REPLIES_VALUES = ["everywhere", "emergencies", "off"] as const;
export type SpokenReplies = (typeof SPOKEN_REPLIES_VALUES)[number];

export const UNIT_LAB_VALUES = ["home", "si", "conventional"] as const;
export type UnitLab = (typeof UNIT_LAB_VALUES)[number];

export const UNIT_BODY_VALUES = ["home", "metric", "imperial"] as const;
export type UnitBody = (typeof UNIT_BODY_VALUES)[number];

export const UNIT_DISTANCE_VALUES = ["home", "metric", "imperial"] as const;
export type UnitDistance = (typeof UNIT_DISTANCE_VALUES)[number];

export const UNIT_TEMPERATURE_VALUES = ["home", "c", "f"] as const;
export type UnitTemperature = (typeof UNIT_TEMPERATURE_VALUES)[number];

export const GOAL_VALUES = ["lose", "maintain", "gain"] as const;
export type Goal = (typeof GOAL_VALUES)[number];

export type PersonSettings = {
  spokenReplies: SpokenReplies;
  voiceSpeed: number;
  listening: boolean;
  currentCountry: string | null;
  unitLab: UnitLab;
  unitBody: UnitBody;
  unitDistance: UnitDistance;
  unitTemperature: UnitTemperature;
  goal: Goal;
  oneAction: boolean;
  reminderRecovery: boolean;
  reminderEssentials: boolean;
  reminderCard: boolean;
  showContactOnCard: boolean;
  cardContactId: string | null;
  cardVisibility: CardVisibility;
  aloneCheckIn: boolean;
  idleLock: boolean;
  idleLockMinutes: number;
};

export const DEFAULT_PERSON_SETTINGS: PersonSettings = {
  spokenReplies: "emergencies",
  voiceSpeed: 1,
  listening: false,
  currentCountry: null,
  unitLab: "home",
  unitBody: "home",
  unitDistance: "home",
  unitTemperature: "home",
  goal: "maintain",
  oneAction: true,
  reminderRecovery: true,
  reminderEssentials: true,
  reminderCard: true,
  showContactOnCard: false,
  cardContactId: null,
  cardVisibility: "protected",
  aloneCheckIn: false,
  idleLock: false,
  idleLockMinutes: 5,
};

export type SettingsPatch = Partial<{
  spokenReplies: SpokenReplies;
  voiceSpeed: number;
  listening: boolean;
  currentCountry: string | null;
  unitLab: UnitLab;
  unitBody: UnitBody;
  unitDistance: UnitDistance;
  unitTemperature: UnitTemperature;
  goal: Goal;
  oneAction: boolean;
  reminderRecovery: boolean;
  reminderEssentials: boolean;
  reminderCard: boolean;
  showContactOnCard: boolean;
  cardContactId: string | null;
  aloneCheckIn: boolean;
  idleLock: boolean;
  idleLockMinutes: number;
}>;

export const SPOKEN_REPLIES_OPTIONS: readonly { value: SpokenReplies; label: string }[] = [
  { value: "everywhere", label: "Everywhere" },
  { value: "emergencies", label: "Emergencies only" },
  { value: "off", label: "Off" },
];

export const GOAL_OPTIONS: readonly { value: Goal; label: string }[] = [
  { value: "lose", label: "Lose" },
  { value: "maintain", label: "Maintain" },
  { value: "gain", label: "Gain" },
];

export const UNIT_LAB_OPTIONS: readonly { value: UnitLab; label: string }[] = [
  { value: "home", label: "Follow home country" },
  { value: "si", label: "SI" },
  { value: "conventional", label: "Conventional" },
];

export const UNIT_BODY_OPTIONS: readonly { value: UnitBody; label: string }[] = [
  { value: "home", label: "Follow home country" },
  { value: "metric", label: "Metric" },
  { value: "imperial", label: "Imperial" },
];

export const UNIT_DISTANCE_OPTIONS: readonly { value: UnitDistance; label: string }[] = [
  { value: "home", label: "Follow home country" },
  { value: "metric", label: "Metric" },
  { value: "imperial", label: "Imperial" },
];

export const UNIT_TEMPERATURE_OPTIONS: readonly { value: UnitTemperature; label: string }[] = [
  { value: "home", label: "Follow home country" },
  { value: "c", label: "Celsius (°C)" },
  { value: "f", label: "Fahrenheit (°F)" },
];

function inValues<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

export function isSpokenReplies(value: unknown): value is SpokenReplies {
  return inValues(SPOKEN_REPLIES_VALUES, value);
}

export function isUnitLab(value: unknown): value is UnitLab {
  return inValues(UNIT_LAB_VALUES, value);
}

export function isUnitBody(value: unknown): value is UnitBody {
  return inValues(UNIT_BODY_VALUES, value);
}

export function isUnitDistance(value: unknown): value is UnitDistance {
  return inValues(UNIT_DISTANCE_VALUES, value);
}

export function isUnitTemperature(value: unknown): value is UnitTemperature {
  return inValues(UNIT_TEMPERATURE_VALUES, value);
}

export function isGoal(value: unknown): value is Goal {
  return inValues(GOAL_VALUES, value);
}

export function optionLabel<T extends string>(
  options: readonly { value: T; label: string }[],
  value: T,
): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function spokenRepliesLabel(value: SpokenReplies): string {
  return optionLabel(SPOKEN_REPLIES_OPTIONS, value);
}

export function goalLabel(value: Goal): string {
  return optionLabel(GOAL_OPTIONS, value);
}

export function unitLabLabel(value: UnitLab): string {
  return optionLabel(UNIT_LAB_OPTIONS, value);
}

export function unitBodyLabel(value: UnitBody): string {
  return optionLabel(UNIT_BODY_OPTIONS, value);
}

export function unitDistanceLabel(value: UnitDistance): string {
  return optionLabel(UNIT_DISTANCE_OPTIONS, value);
}

export function unitTemperatureLabel(value: UnitTemperature): string {
  return optionLabel(UNIT_TEMPERATURE_OPTIONS, value);
}

export function formatVoiceSpeed(speed: number): string {
  return `${clampVoiceSpeed(speed).toFixed(1)}×`;
}

/* The slider range, 0.5x to 2x in steps of 0.1. */
export function clampVoiceSpeed(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.round(Math.min(2, Math.max(0.5, value)) * 10) / 10;
}

/* In an emergency the speed is held between 0.8x and 1.25x. */
export function clampEmergencySpeed(value: number): number {
  if (!Number.isFinite(value)) return 1;
  const clamped = Math.min(1.25, Math.max(0.8, value));
  return Math.round(clamped * 100) / 100;
}

export type SpeechContext = "emergency" | "other";

/* Everywhere speaks in every context; emergencies only in the emergency flow; off never. */
export function shouldSpeak(spokenReplies: SpokenReplies, context: SpeechContext): boolean {
  if (spokenReplies === "off") return false;
  if (spokenReplies === "everywhere") return true;
  return context === "emergency";
}

/* ---------- choices kept on this phone only ---------- */

export const VOICE_STORAGE_KEY = "pronoia.voice";
export const KEEP_PACK_STORAGE_KEY = "pronoia.keepPack";
export const USE_LOCATION_STORAGE_KEY = "pronoia.useLocation";

export type StoredVoice = {
  voiceURI: string;
  name: string;
  lang: string;
};

export function parseStoredVoice(raw: string | null): StoredVoice | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredVoice>;
    if (
      typeof value.voiceURI === "string" &&
      typeof value.name === "string" &&
      value.name.length > 0 &&
      typeof value.lang === "string"
    ) {
      return { voiceURI: value.voiceURI, name: value.name, lang: value.lang };
    }
  } catch {
    return null;
  }
  return null;
}

export function serializeStoredVoice(voice: StoredVoice): string {
  return JSON.stringify({ voiceURI: voice.voiceURI, name: voice.name, lang: voice.lang });
}

/* ---------- unit conversions ---------- */

export const KM_PER_MILE = 1.609344;
export const LB_PER_KG = 2.2046226218;
export const CM_PER_IN = 2.54;

export function kmToMi(km: number): number {
  return km / KM_PER_MILE;
}

export function miToKm(miles: number): number {
  return miles * KM_PER_MILE;
}

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

export function lbToKg(lb: number): number {
  return lb / LB_PER_KG;
}

export function cmToIn(cm: number): number {
  return cm / CM_PER_IN;
}

export function inToCm(inches: number): number {
  return inches * CM_PER_IN;
}

export function cToF(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

export function fToC(fahrenheit: number): number {
  return ((fahrenheit - 32) * 5) / 9;
}

/* ---------- versions shown on About ---------- */

export const RULE_TABLE_VERSION = "1.0.0";

export const PROTOCOL_VERSIONS: readonly { name: string; version: string }[] = [
  { name: "Emergency rules", version: RULE_TABLE_VERSION },
  { name: "First aid steps", version: RULE_TABLE_VERSION },
  { name: "Quick log reader", version: RULE_TABLE_VERSION },
  { name: "Daily maths", version: RULE_TABLE_VERSION },
];
