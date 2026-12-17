/*
 * Step 3, Emergency essentials: the six things a paramedic asks first.
 * Shared by the screen (to answer at once) and the server (which decides).
 * Nothing is chosen in advance: blood group and pregnancy start as "not_answered",
 * and each list starts as "not_answered" (PHASE-B-DECISIONS 1).
 */

/* ---------- blood group ---------- */

export const BLOOD_GROUPS = [
  { value: "A+", label: "A+" },
  { value: "A-", label: "A−" },
  { value: "B+", label: "B+" },
  { value: "B-", label: "B−" },
  { value: "AB+", label: "AB+" },
  { value: "AB-", label: "AB−" },
  { value: "O+", label: "O+" },
  { value: "O-", label: "O−" },
] as const;

export type BloodGroupChoice = (typeof BLOOD_GROUPS)[number]["value"];
export type BloodGroupValue = BloodGroupChoice | "not_known" | "not_answered";

export function isBloodGroupValue(v: unknown): v is BloodGroupValue {
  return v === "not_known" || v === "not_answered" || BLOOD_GROUPS.some((g) => g.value === v);
}

export function bloodGroupLabel(value: string): string {
  return BLOOD_GROUPS.find((g) => g.value === value)?.label ?? value;
}

/* ---------- pregnancy (Yes / No / Not answered; PHASE-B-DECISIONS 1) ---------- */

export const PREGNANCY_CHOICES = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "not_answered", label: "Not answered" },
] as const;

export type PregnancyValue = (typeof PREGNANCY_CHOICES)[number]["value"];

export function isPregnancyValue(v: unknown): v is PregnancyValue {
  return v === "yes" || v === "no" || v === "not_answered";
}

/* ---------- the four listed essentials ---------- */

export const ESSENTIAL_LISTS = ["allergies", "medications", "conditions", "devices"] as const;
export type EssentialList = (typeof ESSENTIAL_LISTS)[number];

export type EssentialStatus = "none" | "listed" | "not_answered";

/* The profiles column that holds each list's status. */
export const ESSENTIAL_STATUS_COLUMNS: Record<EssentialList, string> = {
  allergies: "allergies_status",
  medications: "medications_status",
  conditions: "conditions_status",
  devices: "devices_status",
};

export function isEssentialList(v: unknown): v is EssentialList {
  return typeof v === "string" && (ESSENTIAL_LISTS as readonly string[]).includes(v);
}

export function isEssentialStatus(v: unknown): v is EssentialStatus {
  return v === "none" || v === "listed" || v === "not_answered";
}

/* The words on screen: None / I have some / Not answered map to none / listed / not_answered. */
export const STATUS_CHOICES = [
  { value: "none", label: "None" },
  { value: "listed", label: "I have some" },
  { value: "not_answered", label: "Not answered" },
] as const;

export const SEVERITIES = [
  { value: "severe", label: "Severe" },
  { value: "moderate", label: "Moderate" },
  { value: "mild", label: "Mild" },
] as const;

export type Severity = (typeof SEVERITIES)[number]["value"];

export function isSeverity(v: unknown): v is Severity {
  return v === "severe" || v === "moderate" || v === "mild";
}

/* ---------- items as typed on the screen ---------- */

export type AllergyFields = { substance: string; reaction: string; severity: Severity | "" };
export type MedicationFields = { genericName: string; dose: string; frequency: string; asNeeded: boolean };
export type ConditionFields = { name: string };
export type DeviceFields = { kind: string };

export type EssentialDraft =
  | { list: "allergies"; fields: AllergyFields }
  | { list: "medications"; fields: MedicationFields }
  | { list: "conditions"; fields: ConditionFields }
  | { list: "devices"; fields: DeviceFields };

/* Items as saved and read back. `list` says which table; devices carry their own `kind`. */
export type StoredEssentialItem =
  | { list: "allergies"; id: string; substance: string; reaction: string; severity: Severity | "unknown" }
  | {
      list: "medications";
      id: string;
      genericName: string;
      dose: string;
      frequency: string;
      asNeeded: boolean;
      recognised: boolean;
    }
  | { list: "conditions"; id: string; name: string }
  | { list: "devices"; id: string; kind: string };

export type StoredItemOf<L extends EssentialList> = Extract<StoredEssentialItem, { list: L }>;

export type EssentialsInitial = {
  bloodGroup: BloodGroupValue;
  pregnancy: PregnancyValue;
  status: Record<EssentialList, EssentialStatus>;
  items: { [L in EssentialList]: StoredItemOf<L>[] };
};

/* One line of text: newlines and runs of spaces become single spaces. */
export function cleanLine(raw: unknown, max: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, max);
}

export const LIMITS = {
  substance: 120,
  reaction: 300,
  genericName: 120,
  dose: 60,
  frequency: 120,
  condition: 120,
  device: 120,
} as const;

export const MESSAGES = {
  substance: "Add what you are allergic to, such as penicillin or peanuts.",
  severity: "Choose how severe it is: Severe, Moderate or Mild.",
  genericName: "Add the medicine's generic name.",
  condition: "Add the name of the condition.",
  device: "Add what the implant or device is.",
} as const;
