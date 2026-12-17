/*
 * Body measures (TECHNICAL.md section 4.2). Pure TypeScript: no network,
 * database, clock or randomness. Missing input never gives a number, and input
 * outside a formula's valid range gives a reason, not a number.
 */
export type FormulaInfo = {
  id: string;
  version: string;
  name: string;
  expression: string;
  source: string;
};

export const BMI_FORMULA: FormulaInfo = {
  id: "body_mass_index",
  version: "1.0.0",
  name: "Body-mass index",
  expression: "weight (kg) ÷ height (m)²",
  source: "World Health Organization. Obesity: preventing and managing the global epidemic. WHO Technical Report Series 894, 2000.",
};

export const WHTR_FORMULA: FormulaInfo = {
  id: "waist_to_height_ratio",
  version: "1.0.0",
  name: "Waist to height",
  expression: "waist ÷ height, in the same unit",
  source: "Ashwell M, Gunn P, Gibson S. Waist-to-height ratio is a better screening tool than waist circumference and BMI for adult cardiometabolic risk factors. Obesity Reviews, 2012.",
};

/* Valid ranges for the formulas (adults), not the wider storage limits. */
export const BMI_VALID = {
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 30, max: 300 },
} as const;

export const WHTR_VALID = {
  heightCm: { min: 120, max: 230 },
  waistCm: { min: 30, max: 300 },
} as const;

export type BodyResult =
  | { status: "missing"; missing: string[] }
  | { status: "out_of_range"; reason: string; formula: FormulaInfo }
  | { status: "ok"; value: number; display: string; note: string; formula: FormulaInfo };

/* Round half up at the requested decimal place (values are positive). */
export function roundTo(value: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/* WHO categories (not shown in pregnancy, which joining does not ask yet). */
export function bmiNote(bmi: number): string {
  if (bmi < 18.5) return "Under the healthy range, below 18.5.";
  if (bmi < 25) return "In the healthy range, 18.5 to 24.9.";
  if (bmi < 30) return "In the overweight range, 25 to 29.9.";
  return "In the obese range, 30 and over.";
}

/* Body-mass index: weight (kg) ÷ height (m)², to one decimal. */
export function computeBmi(input: { heightCm: number | null; weightKg: number | null }): BodyResult {
  const missing: string[] = [];
  if (input.heightCm === null) missing.push("height");
  if (input.weightKg === null) missing.push("weight");
  if (missing.length || input.heightCm === null || input.weightKg === null) {
    return { status: "missing", missing };
  }
  const { heightCm: h, weightKg: w } = input;
  if (
    h < BMI_VALID.heightCm.min ||
    h > BMI_VALID.heightCm.max ||
    w < BMI_VALID.weightKg.min ||
    w > BMI_VALID.weightKg.max
  ) {
    return {
      status: "out_of_range",
      reason: "Shown only for heights 1.2 to 2.3 m and weights 30 to 300 kg.",
      formula: BMI_FORMULA,
    };
  }
  const value = roundTo(w / (h / 100) ** 2, 1);
  return { status: "ok", value, display: value.toFixed(1), note: bmiNote(value), formula: BMI_FORMULA };
}

/* Waist-to-height ratio: waist ÷ height in the same unit, to two decimals. */
export function computeWaistToHeight(input: { heightCm: number | null; waistCm: number | null }): BodyResult {
  const missing: string[] = [];
  if (input.heightCm === null) missing.push("height");
  if (input.waistCm === null) missing.push("waist");
  if (missing.length || input.heightCm === null || input.waistCm === null) {
    return { status: "missing", missing };
  }
  const { heightCm: h, waistCm: w } = input;
  if (h < WHTR_VALID.heightCm.min || h > WHTR_VALID.heightCm.max || w < WHTR_VALID.waistCm.min || w > WHTR_VALID.waistCm.max) {
    return {
      status: "out_of_range",
      reason: "Shown only for heights 1.2 to 2.3 m and waists 30 to 300 cm.",
      formula: WHTR_FORMULA,
    };
  }
  const value = roundTo(w / h, 2);
  return {
    status: "ok",
    value,
    display: value.toFixed(2),
    note: value < 0.5 ? "Under 0.5, the healthy line." : "0.5 or over, above the healthy line.",
    formula: WHTR_FORMULA,
  };
}
