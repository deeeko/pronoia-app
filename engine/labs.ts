/*
 * Lab results, unit conversion and the two age estimates.
 *
 * Biological age: PhenoAge (Levine ME et al., 2018, Aging 10:573-591) using the
 * closed form from TECHNICAL.md 28.5. The linear predictor is
 *   xb = -19.907 + sum(beta_i * x_i) + 0.0804 * age
 * and the estimate is
 *   141.50225 + (ln(0.00553 * K) + xb) / c
 * with g = 0.0076927, c = 0.090165 and K = (e^(120g) - 1) / g.
 * The 95% range uses the published marker variation coefficients and the
 * slopes beta_i / c (TECHNICAL.md 28.5).
 *
 * Fitness age: HUNT non-exercise model (Nes BM et al., 2011, Med Sci Sports
 * Exerc 43:2024-2030) and the three-phrase rule from TECHNICAL.md 28.8.
 * The age table below is stored as data and interpolated linearly. Its
 * constants are marked verify in TECHNICAL.md 28.18.
 *
 * Pure TypeScript: no network, database, clock or randomness.
 */
import type { FormulaInfo } from "./body";

export type LabMarkerKey =
  | "albumin"
  | "creatinine"
  | "glucose"
  | "crp"
  | "lymphocytes"
  | "mcv"
  | "rdw"
  | "alp"
  | "wbc"
  | "haemoglobin"
  | "hba1c"
  | "total_cholesterol"
  | "ldl"
  | "hdl"
  | "triglycerides"
  | "egfr"
  | "alt"
  | "tsh"
  | "vitamin_d"
  | "ferritin";

export type LabUnitPreference = "home" | "si" | "conventional";

type AlternateUnit = {
  unit: string;
  toCanonical: (value: number) => number;
  fromCanonical: (value: number) => number;
};

export type LabMarkerInfo = {
  label: string;
  canonicalUnit: string;
  alternate?: AlternateUnit;
};

export const LAB_MARKER_ORDER: readonly LabMarkerKey[] = [
  "haemoglobin",
  "hba1c",
  "glucose",
  "total_cholesterol",
  "ldl",
  "hdl",
  "triglycerides",
  "creatinine",
  "egfr",
  "alt",
  "tsh",
  "vitamin_d",
  "ferritin",
  "albumin",
  "crp",
  "lymphocytes",
  "mcv",
  "rdw",
  "alp",
  "wbc",
];

export const LAB_MARKERS: Record<LabMarkerKey, LabMarkerInfo> = {
  albumin: { label: "Albumin", canonicalUnit: "g/L" },
  creatinine: {
    label: "Creatinine",
    canonicalUnit: "µmol/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value * 88.4,
      fromCanonical: (value) => value / 88.4,
    },
  },
  glucose: {
    label: "Fasting glucose",
    canonicalUnit: "mmol/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value / 18.0182,
      fromCanonical: (value) => value * 18.0182,
    },
  },
  crp: {
    label: "C-reactive protein",
    canonicalUnit: "mg/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value * 10,
      fromCanonical: (value) => value / 10,
    },
  },
  lymphocytes: { label: "Lymphocytes", canonicalUnit: "%" },
  mcv: { label: "Mean cell volume", canonicalUnit: "fL" },
  rdw: { label: "Red cell distribution width", canonicalUnit: "%" },
  alp: { label: "Alkaline phosphatase", canonicalUnit: "U/L" },
  wbc: {
    label: "White cells",
    canonicalUnit: "10^9/L",
    alternate: {
      unit: "10^3/µL",
      toCanonical: (value) => value,
      fromCanonical: (value) => value,
    },
  },
  haemoglobin: {
    label: "Haemoglobin",
    canonicalUnit: "g/L",
    alternate: {
      unit: "g/dL",
      toCanonical: (value) => value * 10,
      fromCanonical: (value) => value / 10,
    },
  },
  hba1c: { label: "HbA1c", canonicalUnit: "%" },
  total_cholesterol: {
    label: "Total cholesterol",
    canonicalUnit: "mmol/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value / 38.67,
      fromCanonical: (value) => value * 38.67,
    },
  },
  ldl: {
    label: "LDL",
    canonicalUnit: "mmol/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value / 38.67,
      fromCanonical: (value) => value * 38.67,
    },
  },
  hdl: {
    label: "HDL",
    canonicalUnit: "mmol/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value / 38.67,
      fromCanonical: (value) => value * 38.67,
    },
  },
  triglycerides: {
    label: "Triglycerides",
    canonicalUnit: "mmol/L",
    alternate: {
      unit: "mg/dL",
      toCanonical: (value) => value / 88.57,
      fromCanonical: (value) => value * 88.57,
    },
  },
  egfr: { label: "eGFR", canonicalUnit: "mL/min/1.73m²" },
  alt: { label: "ALT", canonicalUnit: "U/L" },
  tsh: { label: "TSH", canonicalUnit: "mIU/L" },
  vitamin_d: {
    label: "Vitamin D",
    canonicalUnit: "nmol/L",
    alternate: {
      unit: "ng/mL",
      toCanonical: (value) => value * 2.5,
      fromCanonical: (value) => value / 2.5,
    },
  },
  ferritin: {
    label: "Ferritin",
    canonicalUnit: "µg/L",
    alternate: {
      unit: "ng/mL",
      toCanonical: (value) => value,
      fromCanonical: (value) => value,
    },
  },
};

export function isLabMarkerKey(value: unknown): value is LabMarkerKey {
  return typeof value === "string" && value in LAB_MARKERS;
}

export function canonicalUnitFor(marker: LabMarkerKey): string {
  return LAB_MARKERS[marker].canonicalUnit;
}

export function allowedUnitsFor(marker: LabMarkerKey): string[] {
  const info = LAB_MARKERS[marker];
  return info.alternate ? [info.canonicalUnit, info.alternate.unit] : [info.canonicalUnit];
}

export function convertToCanonicalUnit(
  marker: LabMarkerKey,
  value: number,
  unit: string,
): number | null {
  if (!Number.isFinite(value)) return null;
  const info = LAB_MARKERS[marker];
  if (unit === info.canonicalUnit) return value;
  if (info.alternate && unit === info.alternate.unit) return info.alternate.toCanonical(value);
  return null;
}

export function convertFromCanonicalUnit(
  marker: LabMarkerKey,
  value: number,
  unit: string,
): number | null {
  if (!Number.isFinite(value)) return null;
  const info = LAB_MARKERS[marker];
  if (unit === info.canonicalUnit) return value;
  if (info.alternate && unit === info.alternate.unit) return info.alternate.fromCanonical(value);
  return null;
}

export function preferredLabUnit(
  marker: LabMarkerKey,
  unitLab: LabUnitPreference,
  homeCountryUnits: string,
): string {
  const conventional =
    unitLab === "conventional" ||
    (unitLab === "home" && homeCountryUnits.trim().toLowerCase() === "us");
  if (conventional && LAB_MARKERS[marker].alternate) return LAB_MARKERS[marker].alternate!.unit;
  return LAB_MARKERS[marker].canonicalUnit;
}

export function formatLabNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  return String(Number(value.toFixed(3)));
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export type LabInputCheck =
  | { ok: true; marker: LabMarkerKey; canonicalValue: number; canonicalUnit: string; takenOn: string }
  | { ok: false; error: string };

export function validateLabResultInput(input: {
  marker: unknown;
  value: unknown;
  unit: unknown;
  takenOn: unknown;
  today?: string;
}): LabInputCheck {
  if (!isLabMarkerKey(input.marker)) {
    return { ok: false, error: "Choose a marker from the list." };
  }
  const marker = input.marker;
  const unit = typeof input.unit === "string" ? input.unit.trim() : "";
  if (!allowedUnitsFor(marker).includes(unit)) {
    return { ok: false, error: "Choose a unit from the list." };
  }

  let value: number;
  if (typeof input.value === "number") {
    value = input.value;
  } else if (typeof input.value === "string") {
    const text = input.value.trim().replace(",", ".");
    if (!text) return { ok: false, error: "Enter a value above 0." };
    value = Number(text);
  } else {
    value = Number.NaN;
  }
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: "Enter a value above 0." };
  }

  const canonical = convertToCanonicalUnit(marker, value, unit);
  if (canonical === null || !Number.isFinite(canonical) || canonical <= 0) {
    return { ok: false, error: "Enter a value above 0." };
  }
  const canonicalValue = Math.round(canonical * 1000) / 1000;
  if (canonicalValue <= 0) return { ok: false, error: "Enter a value above 0." };

  const takenOn = typeof input.takenOn === "string" ? input.takenOn.trim() : "";
  if (!isIsoDate(takenOn)) {
    return { ok: false, error: "Add the date as year, month and day." };
  }
  const today = input.today ?? new Date().toISOString().slice(0, 10);
  if (takenOn > today) {
    return { ok: false, error: "The date can't be in the future." };
  }

  return {
    ok: true,
    marker,
    canonicalValue,
    canonicalUnit: canonicalUnitFor(marker),
    takenOn,
  };
}

export type LabResultLike = {
  marker: LabMarkerKey;
  value: number;
  takenOn: string;
  createdAt?: string;
};

/* The newest result for each marker (same-day ties go to the newest row). */
export function latestLabValues(
  results: readonly LabResultLike[],
): Partial<Record<LabMarkerKey, number>> {
  const newest = new Map<LabMarkerKey, { value: number; takenOn: string; createdAt: string }>();
  for (const row of results) {
    if (!Number.isFinite(row.value) || row.value <= 0) continue;
    const previous = newest.get(row.marker);
    const createdAt = row.createdAt ?? "";
    if (
      !previous ||
      row.takenOn > previous.takenOn ||
      (row.takenOn === previous.takenOn && createdAt > previous.createdAt)
    ) {
      newest.set(row.marker, { value: row.value, takenOn: row.takenOn, createdAt });
    }
  }
  const values: Partial<Record<LabMarkerKey, number>> = {};
  for (const [marker, row] of newest) values[marker] = row.value;
  return values;
}

export function ageInYears(
  dateOfBirth: string | null | undefined,
  today: Date = new Date(),
): number | null {
  if (!dateOfBirth || !isIsoDate(dateOfBirth)) return null;
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const ty = today.getUTCFullYear();
  const tm = today.getUTCMonth() + 1;
  const td = today.getUTCDate();
  let age = ty - year;
  if (tm < month || (tm === month && td < day)) age -= 1;
  return age >= 0 ? age : null;
}

/* ---------- Biological age (PhenoAge, Levine et al., 2018) ---------- */

export const FOUR_IN_FIVE_Z = 0.84;

export const PHENO_AGE_FORMULA: FormulaInfo = {
  id: "phenoage",
  version: "1.0.0",
  name: "Biological age",
  expression: "141.50225 + (ln(0.00553 × K) + xb) / c",
  source:
    "Levine ME, Lu AT, Quach A, et al. An epigenetic biomarker of aging for lifespan and healthspan. Aging (Albany NY). 2018;10(4):573-591. doi:10.18632/aging.101414.",
};

const PHENO_G = 0.0076927;
const PHENO_C = 0.090165;
const PHENO_K = (Math.exp(120 * PHENO_G) - 1) / PHENO_G;
const PHENO_AGE_INTERCEPT = 141.50225;
const PHENO_AGE_BASE = -19.907;
const PHENO_AGE_COEF = 0.0804;

const PHENO_TERMS: readonly {
  marker: LabMarkerKey;
  beta: number;
  cv: number;
  log?: boolean;
}[] = [
  { marker: "albumin", beta: -0.0336, cv: 0.0328 },
  { marker: "creatinine", beta: 0.0095, cv: 0.0541 },
  { marker: "glucose", beta: 0.1953, cv: 0.0539 },
  { marker: "crp", beta: 0.0954, cv: 0.423, log: true },
  { marker: "lymphocytes", beta: -0.012, cv: 0.1077 },
  { marker: "mcv", beta: 0.0268, cv: 0.0128 },
  { marker: "rdw", beta: 0.3306, cv: 0.0227 },
  { marker: "alp", beta: 0.00188, cv: 0.0626 },
  { marker: "wbc", beta: 0.0554, cv: 0.114 },
];

export type BiologicalAgeWord = "Younger than your years" | "Older than your years";

export type BiologicalAgeResult =
  | {
      status: "missing";
      estimate: null;
      range: null;
      word: null;
      chronologicalAge: number | null;
      missing: string[];
      reason: string;
    }
  | {
      status: "invalid";
      estimate: null;
      range: null;
      word: null;
      chronologicalAge: number;
      reason: string;
    }
  | {
      status: "ok";
      estimate: number;
      uncertainty: number;
      range: { low: number; high: number };
      word: BiologicalAgeWord | null;
      chronologicalAge: number;
      formula: FormulaInfo;
    };

function joinPlain(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  if (words.length === 2) return `${words[0]} and ${words[1]}`;
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/* Outer phrase only when the estimate is at least 4-in-5 sure on that side. */
export function outerWordForDifference(
  difference: number,
  uncertainty: number,
): BiologicalAgeWord | null {
  if (!Number.isFinite(difference) || !Number.isFinite(uncertainty) || uncertainty <= 0) {
    return null;
  }
  const threshold = FOUR_IN_FIVE_Z * uncertainty;
  if (difference >= threshold) return "Younger than your years";
  if (difference <= -threshold) return "Older than your years";
  return null;
}

export function biologicalAge(input: {
  chronologicalAge: number | null;
  values: Partial<Record<LabMarkerKey, number | null | undefined>>;
}): BiologicalAgeResult {
  const missing: string[] = [];
  const age = input.chronologicalAge;
  if (age === null || !Number.isFinite(age) || age <= 0) missing.push("your date of birth");

  for (const term of PHENO_TERMS) {
    const value = input.values[term.marker];
    if (value === null || value === undefined || !Number.isFinite(value)) {
      missing.push(LAB_MARKERS[term.marker].label);
    } else if (value <= 0) {
      return {
        status: "invalid",
        estimate: null,
        range: null,
        word: null,
        chronologicalAge: age ?? 0,
        reason: `${LAB_MARKERS[term.marker].label} must be above 0.`,
      };
    }
  }

  if (missing.length > 0) {
    return {
      status: "missing",
      estimate: null,
      range: null,
      word: null,
      chronologicalAge: age ?? null,
      missing,
      reason: `Add ${joinPlain(missing)} to get a biological age.`,
    };
  }

  const chronologicalAge = age as number;
  const x = PHENO_TERMS.map((term) => {
    const value = input.values[term.marker] as number;
    if (term.log) {
      const mgDl = term.marker === "crp" ? value / 10 : value;
      return Math.log(mgDl);
    }
    return value;
  });

  const xb =
    PHENO_AGE_BASE +
    PHENO_TERMS.reduce((sum, term, index) => sum + term.beta * x[index], 0) +
    PHENO_AGE_COEF * chronologicalAge;
  const estimate = PHENO_AGE_INTERCEPT + (Math.log(0.00553 * PHENO_K) + xb) / PHENO_C;

  const uncertainty = Math.sqrt(
    PHENO_TERMS.reduce((sum, term, index) => {
      const slope = term.beta / PHENO_C;
      const spread = term.log ? term.cv : x[index] * term.cv;
      return sum + (slope * spread) ** 2;
    }, 0),
  );
  const half = 1.96 * uncertainty;

  return {
    status: "ok",
    estimate,
    uncertainty,
    range: { low: estimate - half, high: estimate + half },
    word: outerWordForDifference(chronologicalAge - estimate, uncertainty),
    chronologicalAge,
    formula: PHENO_AGE_FORMULA,
  };
}

/* ---------- Fitness age (HUNT non-exercise model, Nes et al., 2011) ---------- */

export const FITNESS_AGE_FORMULA: FormulaInfo = {
  id: "hunt_fitness_age",
  version: "1.0.0",
  name: "Fitness age",
  expression: "VO2peak = constant + age + waist + resting pulse + activity index",
  source:
    "Nes BM, Janszky I, Vatten LJ, Nilsen TIL, Aspenes ST, Wisløff U. Estimating V·O2peak from a nonexercise prediction model: the HUNT Study, Norway. Med Sci Sports Exerc. 2011;43(11):2024-2030. doi:10.1249/MSS.0b013e31821d3f6f.",
};

export const FITNESS_AGE_MODEL = {
  male: { constant: 100.27, age: -0.296, waist: -0.369, pulse: -0.155, activity: 0.226, standardError: 5.7 },
  female: { constant: 74.74, age: -0.247, waist: -0.259, pulse: -0.114, activity: 0.198, standardError: 5.1 },
} as const;

/* HUNT age table, typical values (*verify*); linear interpolation and edge extrapolation. */
export const FITNESS_AGE_TABLE = {
  male: [
    { age: 20, uptake: 51.0 },
    { age: 30, uptake: 47.5 },
    { age: 40, uptake: 44.0 },
    { age: 50, uptake: 40.5 },
    { age: 60, uptake: 37.0 },
    { age: 70, uptake: 33.5 },
    { age: 80, uptake: 30.0 },
  ],
  female: [
    { age: 20, uptake: 43.0 },
    { age: 30, uptake: 39.5 },
    { age: 40, uptake: 36.0 },
    { age: 50, uptake: 32.5 },
    { age: 60, uptake: 29.0 },
    { age: 70, uptake: 25.5 },
    { age: 80, uptake: 22.0 },
  ],
} as const;

export type FitnessAgeSex = "male" | "female";
export type FitnessAgePhrase = "Younger than your years" | "About your age" | "Older than your years";

export type FitnessAgeResult =
  | {
      status: "missing";
      phrase: null;
      missing: string[];
      reason: string;
    }
  | {
      status: "invalid";
      phrase: null;
      reason: string;
    }
  | {
      status: "ok";
      phrase: FitnessAgePhrase;
      estimatedUptake: number;
      averageForAge: number;
      difference: number;
      standardError: number;
      threshold: number;
      ageEstimate: number;
      uncertaintyYears: number;
      rangeYears: { low: number; high: number };
      formula: FormulaInfo;
    };

function tableForSex(sex: FitnessAgeSex) {
  return sex === "male" ? FITNESS_AGE_TABLE.male : FITNESS_AGE_TABLE.female;
}

export function populationMeanUptake(sex: FitnessAgeSex, age: number): number {
  const table = tableForSex(sex);
  if (age <= table[0].age) {
    const slope = (table[1].uptake - table[0].uptake) / (table[1].age - table[0].age);
    return table[0].uptake + slope * (age - table[0].age);
  }
  for (let i = 0; i < table.length - 1; i += 1) {
    const a = table[i];
    const b = table[i + 1];
    if (age <= b.age) {
      const t = (age - a.age) / (b.age - a.age);
      return a.uptake + t * (b.uptake - a.uptake);
    }
  }
  const a = table[table.length - 2];
  const b = table[table.length - 1];
  const slope = (b.uptake - a.uptake) / (b.age - a.age);
  return b.uptake + slope * (age - b.age);
}

function invertPopulationMeanUptake(sex: FitnessAgeSex, uptake: number): number {
  const table = tableForSex(sex);
  for (let i = 0; i < table.length - 1; i += 1) {
    const a = table[i];
    const b = table[i + 1];
    const lo = Math.min(a.uptake, b.uptake);
    const hi = Math.max(a.uptake, b.uptake);
    if (uptake >= lo && uptake <= hi) {
      const t = (uptake - a.uptake) / (b.uptake - a.uptake);
      return a.age + t * (b.age - a.age);
    }
  }
  const a = table[table.length - 2];
  const b = table[table.length - 1];
  const slope = (b.uptake - a.uptake) / (b.age - a.age);
  return b.age + (uptake - b.uptake) / slope;
}

export function fitnessAgePhraseForDifference(
  difference: number,
  standardError: number,
): FitnessAgePhrase {
  if (!Number.isFinite(difference) || !Number.isFinite(standardError) || standardError <= 0) {
    return "About your age";
  }
  const threshold = FOUR_IN_FIVE_Z * standardError;
  if (difference >= threshold) return "Younger than your years";
  if (difference <= -threshold) return "Older than your years";
  return "About your age";
}

export function fitnessAge(input: {
  chronologicalAge: number | null;
  sex: string | null | undefined;
  waistCm: number | null;
  restingHeartRate: number | null;
  activityIndex: number | null;
}): FitnessAgeResult {
  const missing: string[] = [];
  const age = input.chronologicalAge;
  if (age === null || !Number.isFinite(age) || age <= 0) missing.push("your date of birth");
  const sex = input.sex === "male" || input.sex === "female" ? input.sex : null;
  if (!sex) missing.push("sex at birth");
  if (input.waistCm === null || !Number.isFinite(input.waistCm)) missing.push("waist");
  if (input.restingHeartRate === null || !Number.isFinite(input.restingHeartRate)) {
    missing.push("resting heart rate");
  }
  if (input.activityIndex === null || !Number.isFinite(input.activityIndex)) {
    missing.push("activity answers");
  }

  if (missing.length > 0) {
    return {
      status: "missing",
      phrase: null,
      missing,
      reason: `Add ${joinPlain(missing)} to see a fitness age.`,
    };
  }

  const chronologicalAge = age as number;
  const model = sex === "male" ? FITNESS_AGE_MODEL.male : FITNESS_AGE_MODEL.female;
  if (
    chronologicalAge < 18 ||
    input.waistCm! < 30 ||
    input.waistCm! > 300 ||
    input.restingHeartRate! < 30 ||
    input.restingHeartRate! > 220 ||
    input.activityIndex! < 0
  ) {
    return {
      status: "invalid",
      phrase: null,
      reason: "Check the waist, resting heart rate and activity answers.",
    };
  }

  const estimatedUptake =
    model.constant +
    model.age * chronologicalAge +
    model.waist * input.waistCm! +
    model.pulse * input.restingHeartRate! +
    model.activity * input.activityIndex!;
  const averageForAge = populationMeanUptake(sex as FitnessAgeSex, chronologicalAge);
  const difference = estimatedUptake - averageForAge;
  const threshold = FOUR_IN_FIVE_Z * model.standardError;
  const phrase = fitnessAgePhraseForDifference(difference, model.standardError);
  const ageEstimate = invertPopulationMeanUptake(sex as FitnessAgeSex, estimatedUptake);
  const uncertaintyYears = model.standardError / 0.35;

  return {
    status: "ok",
    phrase,
    estimatedUptake,
    averageForAge,
    difference,
    standardError: model.standardError,
    threshold,
    ageEstimate,
    uncertaintyYears,
    rangeYears: {
      low: ageEstimate - 1.96 * uncertaintyYears,
      high: ageEstimate + 1.96 * uncertaintyYears,
    },
    formula: FITNESS_AGE_FORMULA,
  };
}
