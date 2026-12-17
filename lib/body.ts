import { roundTo } from "@/engine/body";

/*
 * Step 2, Your body: units, conversions and input rules, shared by the screen
 * (to answer at once) and the server (which decides).
 * Everything is stored in metric (cm, kg); the chosen unit is kept only for
 * showing the numbers back (db/README.md, migration 0002).
 * Weight units are kg and lb only (PHASE-B-DECISIONS 3); waist follows the
 * height unit (cm, or inches when ft and in is chosen).
 */
export type HeightUnit = "cm" | "ft_in";
export type WeightUnit = "kg" | "lb";

export const HEIGHT_UNITS: { value: HeightUnit; label: string }[] = [
  { value: "cm", label: "cm" },
  { value: "ft_in", label: "ft and in" },
];

export const WEIGHT_UNITS: { value: WeightUnit; label: string }[] = [
  { value: "kg", label: "kg" },
  { value: "lb", label: "lb" },
];

export function isHeightUnit(v: unknown): v is HeightUnit {
  return v === "cm" || v === "ft_in";
}

export function isWeightUnit(v: unknown): v is WeightUnit {
  return v === "kg" || v === "lb";
}

export const CM_PER_IN = 2.54;
export const LB_PER_KG = 2.2046226218;

/* Storage limits, the same as the body_metrics check constraints in migration 0002. */
export const BODY_LIMITS = {
  heightCm: { min: 50, max: 280 },
  weightKg: { min: 10, max: 500 },
  waistCm: { min: 30, max: 300 },
} as const;

/* What the screen sends: only the fields that changed. null clears a value. */
export type BodyPatch = {
  heightCm?: number | null;
  weightKg?: number | null;
  waistCm?: number | null;
  heightUnit?: HeightUnit;
  weightUnit?: WeightUnit;
};

/* Defaults from the home country's region pack: US uses feet, inches and pounds. */
export function defaultUnits(countryUnits: string): { heightUnit: HeightUnit; weightUnit: WeightUnit } {
  return countryUnits === "us" ? { heightUnit: "ft_in", weightUnit: "lb" } : { heightUnit: "cm", weightUnit: "kg" };
}

export type StoredBody = {
  height_cm: number | string | null;
  weight_kg: number | string | null;
  waist_cm: number | string | null;
  height_unit: string | null;
  weight_unit: string | null;
};

export type InitialBody = {
  heightCm: number | null;
  weightKg: number | null;
  waistCm: number | null;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  /* What the database row holds for the units, so a first save can keep a non-default choice. */
  storedHeightUnit: HeightUnit;
  storedWeightUnit: WeightUnit;
};

function numberOrNull(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? roundMetric(n) : null;
}

/* The starting values for step 2: stored metric values, and the units to show. */
export function initialBody(row: StoredBody | null, countryUnits: string): InitialBody {
  const fromCountry = defaultUnits(countryUnits);
  const storedHeightUnit = row && isHeightUnit(row.height_unit) ? row.height_unit : "cm";
  const storedWeightUnit = row && isWeightUnit(row.weight_unit) ? row.weight_unit : "kg";
  const heightCm = numberOrNull(row?.height_cm);
  const weightKg = numberOrNull(row?.weight_kg);
  const waistCm = numberOrNull(row?.waist_cm);
  const hasValues = heightCm !== null || weightKg !== null || waistCm !== null;

  /* A row with no values yet still holds the database defaults: those do not count as a choice. */
  const heightUnit = hasValues ? storedHeightUnit : storedHeightUnit !== "cm" ? storedHeightUnit : fromCountry.heightUnit;
  const weightUnit = hasValues ? storedWeightUnit : storedWeightUnit !== "kg" ? storedWeightUnit : fromCountry.weightUnit;

  return { heightCm, weightKg, waistCm, heightUnit, weightUnit, storedHeightUnit, storedWeightUnit };
}

/* Metric values are kept to one decimal place, as the database stores them. */
export function roundMetric(v: number): number {
  return roundTo(v, 1);
}

/* A number without needless trailing zeros: 168.0 → "168", 167.6 → "167.6". */
export function formatTrim(v: number, digits: number): string {
  const s = roundTo(v, digits).toFixed(digits);
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/* ---------- showing stored metric values in the chosen unit ---------- */

export type HeightTexts = { cm: string; feet: string; inches: string };

export function heightTexts(cm: number | null, unit: HeightUnit): HeightTexts {
  if (cm === null) return { cm: "", feet: "", inches: "" };
  const totalIn = cm / CM_PER_IN;
  let feet = Math.floor(totalIn / 12);
  let inches = roundTo(totalIn - feet * 12, 1);
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  return { cm: formatTrim(cm, 1), feet: String(feet), inches: formatTrim(inches, 1) };
}

export function weightText(kg: number | null, unit: WeightUnit): string {
  if (kg === null) return "";
  return formatTrim(unit === "kg" ? kg : kg * LB_PER_KG, 1);
}

export function waistUnit(heightUnit: HeightUnit): "cm" | "in" {
  return heightUnit === "cm" ? "cm" : "in";
}

export function waistText(cm: number | null, heightUnit: HeightUnit): string {
  if (cm === null) return "";
  return formatTrim(heightUnit === "cm" ? cm : cm / CM_PER_IN, 1);
}

/* ---------- reading what was typed ---------- */

export type ParsedNumber =
  | { kind: "empty" }
  | { kind: "partial"; message: string | null }
  | { kind: "ok"; value: number };

export function parseDecimal(raw: string): number | null {
  const t = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/* Keep only digits and one decimal mark, with the digit limits for the field. */
export function cleanDecimalInput(raw: string, maxIntDigits: number, decimals: number): string {
  let v = raw.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const firstDot = v.indexOf(".");
  if (firstDot !== -1) v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, "");
  const [int = "", dec] = v.split(".");
  if (int === "" && dec !== undefined) return "";
  const whole = int.slice(0, maxIntDigits);
  if (dec === undefined) return whole;
  return `${whole}.${dec.slice(0, decimals)}`;
}

export function heightRangeMessage(unit: HeightUnit): string {
  return unit === "cm"
    ? "Enter a height between 50 and 280 cm."
    : "Enter a height between 1 ft 8 in and 9 ft 2 in.";
}

export function weightRangeMessage(unit: WeightUnit): string {
  return unit === "kg" ? "Enter a weight between 10 and 500 kg." : "Enter a weight between 22 and 1102 lb.";
}

export function waistRangeMessage(heightUnit: HeightUnit): string {
  return heightUnit === "cm" ? "Enter a waist between 30 and 300 cm." : "Enter a waist between 12 and 118 in.";
}

export function parseHeight(unit: HeightUnit, texts: HeightTexts): ParsedNumber {
  if (unit === "cm") {
    if (texts.cm.trim() === "") return { kind: "empty" };
    const n = parseDecimal(texts.cm);
    if (n === null) return { kind: "partial", message: null };
    if (n < BODY_LIMITS.heightCm.min || n > BODY_LIMITS.heightCm.max) {
      return { kind: "partial", message: heightRangeMessage("cm") };
    }
    return { kind: "ok", value: roundMetric(n) };
  }
  const f = texts.feet.trim();
  const i = texts.inches.trim();
  if (!f && !i) return { kind: "empty" };
  if (!f) return { kind: "partial", message: "Add the feet." };
  if (!/^\d+$/.test(f)) return { kind: "partial", message: null };
  const feet = Number(f);
  const inches = i === "" ? 0 : parseDecimal(i);
  if (inches === null) return { kind: "partial", message: null };
  if (inches >= 12) return { kind: "partial", message: "Inches go from 0 to 11." };
  const cm = roundMetric((feet * 12 + inches) * CM_PER_IN);
  if (cm < BODY_LIMITS.heightCm.min || cm > BODY_LIMITS.heightCm.max) {
    return { kind: "partial", message: heightRangeMessage("ft_in") };
  }
  return { kind: "ok", value: cm };
}

export function parseWeight(unit: WeightUnit, text: string): ParsedNumber {
  if (text.trim() === "") return { kind: "empty" };
  const n = parseDecimal(text);
  if (n === null) return { kind: "partial", message: null };
  const kg = roundMetric(unit === "kg" ? n : n / LB_PER_KG);
  if (kg < BODY_LIMITS.weightKg.min || kg > BODY_LIMITS.weightKg.max) {
    return { kind: "partial", message: weightRangeMessage(unit) };
  }
  return { kind: "ok", value: kg };
}

export function parseWaist(heightUnit: HeightUnit, text: string): ParsedNumber {
  if (text.trim() === "") return { kind: "empty" };
  const n = parseDecimal(text);
  if (n === null) return { kind: "partial", message: null };
  const cm = roundMetric(heightUnit === "cm" ? n : n * CM_PER_IN);
  if (cm < BODY_LIMITS.waistCm.min || cm > BODY_LIMITS.waistCm.max) {
    return { kind: "partial", message: waistRangeMessage(heightUnit) };
  }
  return { kind: "ok", value: cm };
}
