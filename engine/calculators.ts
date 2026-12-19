/*
 * Emergency calculators. Pure functions, fixed rules and no network.
 *
 * Sources:
 * - Glasgow Coma Scale: Teasdale G, Jennett B. Assessment of coma and impaired
 *   consciousness. A practical scale. Lancet. 1974;2(7872):81-84.
 * - Revised Trauma Score: Champion HR, Sacco WJ, Copes WS, Gann DS,
 *   Gennarelli TA, Flanagan ME. A revision of the Trauma Score. J Trauma.
 *   1989;29(5):623-629.
 * - Shock index: Allgower M, Burri C. Shock index. Dtsch Med Wochenschr.
 *   1967;92(43):1947-1950.
 * - Parkland formula: Baxter CR, Shires T. Physiological response to
 *   crystalloid resuscitation of severe burns. Ann N Y Acad Sci.
 *   1968;150(3):874-894.
 * - Rule of nines: Wallace AB. The exposure treatment of burns. Lancet.
 *   1951;1(6653):501-504.
 */

export const CALCULATOR_DISCLAIMER =
  "Not a diagnosis. The call-taker's instructions come first.";

export const CALCULATOR_SOURCES = {
  gcs: "Teasdale G, Jennett B. Assessment of coma and impaired consciousness. A practical scale. Lancet. 1974;2(7872):81-84.",
  rts: "Champion HR, Sacco WJ, Copes WS, Gann DS, Gennarelli TA, Flanagan ME. A revision of the Trauma Score. J Trauma. 1989;29(5):623-629.",
  shockIndex:
    "Allgower M, Burri C. Shock index. Dtsch Med Wochenschr. 1967;92(43):1947-1950.",
  parkland:
    "Baxter CR, Shires T. Physiological response to crystalloid resuscitation of severe burns. Ann N Y Acad Sci. 1968;150(3):874-894.",
  tbsa: "Wallace AB. The exposure treatment of burns. Lancet. 1951;1(6653):501-504.",
} as const;

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function finiteNumber(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

/* ---------- Glasgow Coma Scale ---------- */

export const GCS_EYE_OPTIONS = [
  { value: 4, label: "Opens eyes on their own" },
  { value: 3, label: "Opens eyes when you speak" },
  { value: 2, label: "Opens eyes only with pain" },
  { value: 1, label: "Does not open eyes" },
] as const;

export const GCS_VERBAL_OPTIONS = [
  { value: 5, label: "Awake and talking normally" },
  { value: 4, label: "Confused" },
  { value: 3, label: "Says words that do not make sense" },
  { value: 2, label: "Makes sounds only" },
  { value: 1, label: "No speech" },
] as const;

export const GCS_MOTOR_OPTIONS = [
  { value: 6, label: "Follows what you ask" },
  { value: 5, label: "Moves away from pain" },
  { value: 4, label: "Pulls away from pain" },
  { value: 3, label: "Bends arms and legs in a strange way" },
  { value: 2, label: "Stretches arms and legs out in a strange way" },
  { value: 1, label: "Does not move" },
] as const;

export type GcsPartKey = "eye" | "verbal" | "motor";
export type GcsPartInput = number | "not_testable" | null | undefined;
export type GcsBand = "severe" | "moderate" | "mild";

export type GcsPartResult = {
  key: GcsPartKey;
  label: string;
  status: "scored" | "not_testable" | "missing";
  score: number | null;
  optionLabel: string | null;
};

export type GcsResult = {
  status: "complete" | "incomplete";
  value: number | null;
  unit: "points";
  band: GcsBand | null;
  bandLabel: string | null;
  parts: GcsPartResult[];
  reason: string | null;
  source: string;
  disclaimer: string;
};

export const GCS_BAND_LABELS: Readonly<Record<GcsBand, string>> = {
  severe: "Severe (8 or less)",
  moderate: "Moderate (9 to 12)",
  mild: "Mild (13 to 15)",
};

function gcsPart(
  key: GcsPartKey,
  label: string,
  value: GcsPartInput,
  options: readonly { value: number; label: string }[],
): GcsPartResult {
  if (value === "not_testable") {
    return { key, label, status: "not_testable", score: null, optionLabel: null };
  }
  const number = typeof value === "number" && Number.isFinite(value) ? value : null;
  const option = number === null ? undefined : options.find((item) => item.value === number);
  if (!option) {
    return { key, label, status: "missing", score: null, optionLabel: null };
  }
  return {
    key,
    label,
    status: "scored",
    score: option.value,
    optionLabel: option.label,
  };
}

export function gcsBand(total: number): GcsBand {
  if (total <= 8) return "severe";
  if (total <= 12) return "moderate";
  return "mild";
}

export function evaluateGcs(input: {
  eye: GcsPartInput;
  verbal: GcsPartInput;
  motor: GcsPartInput;
}): GcsResult {
  const parts = [
    gcsPart("eye", "Eye opening", input.eye, GCS_EYE_OPTIONS),
    gcsPart("verbal", "Verbal response", input.verbal, GCS_VERBAL_OPTIONS),
    gcsPart("motor", "Motor response", input.motor, GCS_MOTOR_OPTIONS),
  ];
  const blocked = parts.filter((part) => part.status !== "scored");
  if (blocked.length > 0) {
    const reasons = blocked.map((part) =>
      part.status === "not_testable"
        ? `${part.label.toLowerCase()} is not testable`
        : `${part.label.toLowerCase()} is not chosen`,
    );
    return {
      status: "incomplete",
      value: null,
      unit: "points",
      band: null,
      bandLabel: null,
      parts,
      reason: `A total needs all three parts: ${reasons.join(", ")}.`,
      source: CALCULATOR_SOURCES.gcs,
      disclaimer: CALCULATOR_DISCLAIMER,
    };
  }

  const total = parts.reduce((sum, part) => sum + (part.score ?? 0), 0);
  const band = gcsBand(total);
  return {
    status: "complete",
    value: total,
    unit: "points",
    band,
    bandLabel: GCS_BAND_LABELS[band],
    parts,
    reason: null,
    source: CALCULATOR_SOURCES.gcs,
    disclaimer: CALCULATOR_DISCLAIMER,
  };
}

/* ---------- Revised Trauma Score ---------- */

export type RtsBand = "normal" | "mild" | "moderate" | "severe";

export const RTS_BAND_LABELS: Readonly<Record<RtsBand, string>> = {
  normal: "Normal",
  mild: "Mild reduction",
  moderate: "Moderate reduction",
  severe: "Severe reduction",
};

export type RtsCoded = {
  gcs: number;
  systolicBp: number;
  respiratoryRate: number;
};

export type RtsResult = {
  status: "ok" | "missing" | "out_of_range";
  value: number | null;
  unit: "points";
  band: RtsBand | null;
  bandLabel: string | null;
  coded: RtsCoded | null;
  missing: string[];
  reason: string | null;
  source: string;
  disclaimer: string;
};

export function codeGcsForRts(gcs: number): number | null {
  if (!Number.isInteger(gcs) || gcs < 3 || gcs > 15) return null;
  if (gcs >= 13) return 4;
  if (gcs >= 9) return 3;
  if (gcs >= 6) return 2;
  if (gcs >= 4) return 1;
  return 0;
}

export function codeSystolicBpForRts(sbp: number): number | null {
  if (!Number.isFinite(sbp) || sbp < 0) return null;
  if (sbp > 89) return 4;
  if (sbp >= 76) return 3;
  if (sbp >= 50) return 2;
  if (sbp >= 1) return 1;
  return 0;
}

export function codeRespiratoryRateForRts(rr: number): number | null {
  if (!Number.isFinite(rr) || rr < 0) return null;
  if (rr >= 10 && rr <= 29) return 4;
  if (rr > 29) return 3;
  if (rr >= 6) return 2;
  if (rr >= 1) return 1;
  return 0;
}

export function rtsBand(value: number): RtsBand {
  if (value >= 7.8408 - 0.00005) return "normal";
  if (value >= 6) return "mild";
  if (value >= 4) return "moderate";
  return "severe";
}

export function evaluateRts(input: {
  gcs: number | null | undefined;
  systolicBp: number | null | undefined;
  respiratoryRate: number | null | undefined;
}): RtsResult {
  const gcs = finiteNumber(input.gcs);
  const sbp = finiteNumber(input.systolicBp);
  const rr = finiteNumber(input.respiratoryRate);
  const missing: string[] = [];
  if (gcs === null) missing.push("GCS");
  if (sbp === null) missing.push("systolic blood pressure");
  if (rr === null) missing.push("respiratory rate");

  const base = {
    unit: "points" as const,
    coded: null,
    missing,
    source: CALCULATOR_SOURCES.rts,
    disclaimer: CALCULATOR_DISCLAIMER,
  };

  if (missing.length > 0) {
    return {
      ...base,
      status: "missing",
      value: null,
      band: null,
      bandLabel: null,
      reason: null,
    };
  }

  const gcsValue = gcs as number;
  const sbpValue = sbp as number;
  const rrValue = rr as number;

  if (!Number.isInteger(gcsValue) || gcsValue < 3 || gcsValue > 15) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "GCS must be a whole number from 3 to 15.",
    };
  }
  if (sbpValue < 0 || sbpValue > 300) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "Systolic blood pressure must be from 0 to 300 mmHg.",
    };
  }
  if (rrValue < 0 || rrValue > 100) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "Respiratory rate must be from 0 to 100 breaths a minute.",
    };
  }

  const coded: RtsCoded = {
    gcs: codeGcsForRts(gcsValue) ?? 0,
    systolicBp: codeSystolicBpForRts(sbpValue) ?? 0,
    respiratoryRate: codeRespiratoryRateForRts(rrValue) ?? 0,
  };
  const value = roundTo(
    0.9368 * coded.gcs + 0.7326 * coded.systolicBp + 0.2908 * coded.respiratoryRate,
    4,
  );
  const band = rtsBand(value);
  return {
    ...base,
    status: "ok",
    value,
    band,
    bandLabel: RTS_BAND_LABELS[band],
    coded,
    reason: null,
  };
}

/* ---------- Shock index ---------- */

export type ShockIndexBand = "below" | "normal" | "above" | "concern";

export const SHOCK_INDEX_BAND_LABELS: Readonly<Record<ShockIndexBand, string>> = {
  below: "Below normal",
  normal: "Normal",
  above: "Above normal",
  concern: "Concern",
};

export type ShockIndexResult = {
  status: "ok" | "missing" | "out_of_range";
  value: number | null;
  unit: "ratio";
  band: ShockIndexBand | null;
  bandLabel: string | null;
  missing: string[];
  reason: string | null;
  source: string;
  disclaimer: string;
};

export function shockIndexBand(value: number): ShockIndexBand {
  if (value < 0.5) return "below";
  if (value <= 0.7) return "normal";
  if (value < 0.9) return "above";
  return "concern";
}

export function evaluateShockIndex(input: {
  heartRate: number | null | undefined;
  systolicBp: number | null | undefined;
}): ShockIndexResult {
  const heartRate = finiteNumber(input.heartRate);
  const sbp = finiteNumber(input.systolicBp);
  const missing: string[] = [];
  if (heartRate === null) missing.push("heart rate");
  if (sbp === null) missing.push("systolic blood pressure");

  const base = {
    unit: "ratio" as const,
    missing,
    source: CALCULATOR_SOURCES.shockIndex,
    disclaimer: CALCULATOR_DISCLAIMER,
  };

  if (missing.length > 0) {
    return {
      ...base,
      status: "missing",
      value: null,
      band: null,
      bandLabel: null,
      reason: null,
    };
  }

  if ((heartRate as number) <= 0) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "Heart rate must be above 0.",
    };
  }
  if ((sbp as number) <= 0) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "Systolic blood pressure must be above 0.",
    };
  }

  const value = roundTo((heartRate as number) / (sbp as number), 2);
  const band = shockIndexBand(value);
  return {
    ...base,
    status: "ok",
    value,
    band,
    bandLabel: SHOCK_INDEX_BAND_LABELS[band],
    reason: null,
  };
}

/* ---------- Parkland formula and rule of nines ---------- */

export const TBSA_AGE_GROUPS = ["adult", "child"] as const;
export type TbsaAgeGroup = (typeof TBSA_AGE_GROUPS)[number];

export const TBSA_AREA_KEYS = [
  "head",
  "leftArm",
  "rightArm",
  "frontTrunk",
  "backTrunk",
  "leftLeg",
  "rightLeg",
  "perineum",
] as const;
export type TbsaAreaKey = (typeof TBSA_AREA_KEYS)[number];

export const TBSA_AREA_LABELS: Readonly<Record<TbsaAreaKey, string>> = {
  head: "Head and neck",
  leftArm: "Left arm",
  rightArm: "Right arm",
  frontTrunk: "Front of trunk",
  backTrunk: "Back of trunk",
  leftLeg: "Left leg",
  rightLeg: "Right leg",
  perineum: "Perineum",
};

export const TBSA_RULE_OF_NINES: Readonly<
  Record<TbsaAgeGroup, Readonly<Record<TbsaAreaKey, number>>>
> = {
  adult: {
    head: 9,
    leftArm: 9,
    rightArm: 9,
    frontTrunk: 18,
    backTrunk: 18,
    leftLeg: 18,
    rightLeg: 18,
    perineum: 1,
  },
  child: {
    head: 18,
    leftArm: 9,
    rightArm: 9,
    frontTrunk: 18,
    backTrunk: 18,
    leftLeg: 13.5,
    rightLeg: 13.5,
    perineum: 1,
  },
};

export function tbsaFromRuleOfNines(
  ageGroup: TbsaAgeGroup,
  areas: readonly TbsaAreaKey[],
): number {
  const table = TBSA_RULE_OF_NINES[ageGroup];
  const selected = new Set(areas);
  let total = 0;
  for (const key of TBSA_AREA_KEYS) {
    if (selected.has(key)) total += table[key];
  }
  return roundTo(total, 1);
}

export type ParklandResult = {
  status: "ok" | "missing" | "out_of_range";
  value: number | null;
  unit: "mL";
  band: "First 24 hours" | null;
  bandLabel: string | null;
  first8hMl: number | null;
  next16hMl: number | null;
  missing: string[];
  reason: string | null;
  source: string;
  disclaimer: string;
};

export function evaluateParkland(input: {
  weightKg: number | null | undefined;
  tbsaPercent: number | null | undefined;
}): ParklandResult {
  const weightKg = finiteNumber(input.weightKg);
  const tbsaPercent = finiteNumber(input.tbsaPercent);
  const missing: string[] = [];
  if (weightKg === null) missing.push("body weight");
  if (tbsaPercent === null) missing.push("% TBSA burned");

  const base = {
    unit: "mL" as const,
    band: "First 24 hours" as const,
    bandLabel: "First 24 hours",
    first8hMl: null,
    next16hMl: null,
    missing,
    source: CALCULATOR_SOURCES.parkland,
    disclaimer: CALCULATOR_DISCLAIMER,
  };

  if (missing.length > 0) {
    return {
      ...base,
      status: "missing",
      value: null,
      band: null,
      bandLabel: null,
      reason: null,
    };
  }

  if ((weightKg as number) <= 0) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "Body weight must be above 0 kg.",
    };
  }
  if ((tbsaPercent as number) < 0 || (tbsaPercent as number) > 100) {
    return {
      ...base,
      status: "out_of_range",
      value: null,
      band: null,
      bandLabel: null,
      reason: "% TBSA burned must be from 0 to 100.",
    };
  }

  const total = Math.round(4 * (weightKg as number) * (tbsaPercent as number));
  const first8hMl = Math.round(total / 2);
  return {
    ...base,
    status: "ok",
    value: total,
    first8hMl,
    next16hMl: total - first8hMl,
    reason: null,
  };
}
