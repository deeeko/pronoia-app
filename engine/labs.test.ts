import test from "node:test";
import assert from "node:assert/strict";
import {
  ageInYears,
  biologicalAge,
  convertFromCanonicalUnit,
  convertToCanonicalUnit,
  FITNESS_AGE_MODEL,
  fitnessAge,
  fitnessAgePhraseForDifference,
  FOUR_IN_FIVE_Z,
  latestLabValues,
  outerWordForDifference,
  populationMeanUptake,
  preferredLabUnit,
  validateLabResultInput,
  type LabMarkerKey,
} from "./labs";

const WORKED_VALUES: Partial<Record<LabMarkerKey, number>> = {
  albumin: 45,
  creatinine: 80,
  glucose: 5,
  crp: 1, // 0.1 mg/dL
  lymphocytes: 30,
  mcv: 90,
  rdw: 13,
  alp: 70,
  wbc: 6,
};

test("unit conversions cover glucose, cholesterol, creatinine, haemoglobin and vitamin D", () => {
  assert.ok(Math.abs(convertFromCanonicalUnit("glucose", 5, "mg/dL")! - 90.091) < 0.001);
  assert.ok(Math.abs(convertToCanonicalUnit("glucose", 90.091, "mg/dL")! - 5) < 0.001);
  assert.ok(Math.abs(convertFromCanonicalUnit("total_cholesterol", 5, "mg/dL")! - 193.35) < 0.001);
  assert.ok(Math.abs(convertFromCanonicalUnit("triglycerides", 1.5, "mg/dL")! - 132.855) < 0.001);
  assert.ok(Math.abs(convertFromCanonicalUnit("creatinine", 88.4, "mg/dL")! - 1) < 0.001);
  assert.ok(Math.abs(convertFromCanonicalUnit("haemoglobin", 140, "g/dL")! - 14) < 0.001);
  assert.ok(Math.abs(convertFromCanonicalUnit("vitamin_d", 75, "ng/mL")! - 30) < 0.001);
  assert.ok(Math.abs(convertFromCanonicalUnit("crp", 5, "mg/dL")! - 0.5) < 0.001);
  assert.equal(convertToCanonicalUnit("glucose", 5, "mmol/L"), 5);
  assert.equal(convertToCanonicalUnit("glucose", 5, "g/L"), null);
  assert.equal(convertFromCanonicalUnit("glucose", 5, "g/L"), null);
});

test("preferred lab unit follows the setting and home country", () => {
  assert.equal(preferredLabUnit("glucose", "home", "NG"), "mmol/L");
  assert.equal(preferredLabUnit("glucose", "home", "US"), "mg/dL");
  assert.equal(preferredLabUnit("glucose", "si", "US"), "mmol/L");
  assert.equal(preferredLabUnit("glucose", "conventional", "NG"), "mg/dL");
  assert.equal(preferredLabUnit("hba1c", "conventional", "US"), "%");
});

test("lab input validation converts to the canonical unit and rejects bad input", () => {
  const ok = validateLabResultInput({
    marker: "glucose",
    value: "90",
    unit: "mg/dL",
    takenOn: "2026-12-18",
    today: "2026-12-18",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.marker, "glucose");
    assert.equal(ok.canonicalUnit, "mmol/L");
    assert.ok(Math.abs(ok.canonicalValue - 4.995) < 0.001);
  }

  assert.equal(validateLabResultInput({ marker: "nope", value: 5, unit: "mmol/L", takenOn: "2026-12-18" }).ok, false);
  assert.equal(validateLabResultInput({ marker: "glucose", value: 5, unit: "g/L", takenOn: "2026-12-18" }).ok, false);
  assert.equal(validateLabResultInput({ marker: "glucose", value: 0, unit: "mmol/L", takenOn: "2026-12-18" }).ok, false);
  assert.equal(validateLabResultInput({ marker: "glucose", value: 5, unit: "mmol/L", takenOn: "18-12-2026" }).ok, false);
  assert.equal(validateLabResultInput({ marker: "glucose", value: 5, unit: "mmol/L", takenOn: "2026-12-19", today: "2026-12-18" }).ok, false);
});

test("latest lab values use the newest date and newest row on a tie", () => {
  const latest = latestLabValues([
    { marker: "glucose", value: 5.5, takenOn: "2026-12-01", createdAt: "2026-12-01T10:00:00Z" },
    { marker: "glucose", value: 5.0, takenOn: "2026-12-18", createdAt: "2026-12-18T08:00:00Z" },
    { marker: "glucose", value: 4.8, takenOn: "2026-12-18", createdAt: "2026-12-18T09:00:00Z" },
    { marker: "hba1c", value: 5.4, takenOn: "2026-12-01" },
  ]);
  assert.equal(latest.glucose, 4.8);
  assert.equal(latest.hba1c, 5.4);
});

test("age in years uses UTC date parts", () => {
  assert.equal(ageInYears("1980-05-10", new Date("2026-05-09T23:00:00Z")), 45);
  assert.equal(ageInYears("1980-05-10", new Date("2026-05-10T00:00:00Z")), 46);
  assert.equal(ageInYears(null), null);
  assert.equal(ageInYears("not-a-date"), null);
});

test("PhenoAge matches the TECHNICAL worked example and keeps its 95% range", () => {
  const result = biologicalAge({ chronologicalAge: 40, values: WORKED_VALUES });
  assert.equal(result.status, "ok");
  if (result.status !== "ok") return;
  assert.ok(Math.abs(result.estimate - 32.972) < 0.01);
  assert.ok(Math.abs(result.uncertainty - 1.645) < 0.01);
  assert.ok(Math.abs(result.range.low - (result.estimate - 1.96 * result.uncertainty)) < 1e-9);
  assert.ok(Math.abs(result.range.high - (result.estimate + 1.96 * result.uncertainty)) < 1e-9);
  assert.equal(result.word, "Younger than your years");
  assert.equal(result.formula.id, "phenoage");
});

test("PhenoAge returns null with the missing inputs and never guesses", () => {
  const missing = biologicalAge({
    chronologicalAge: 40,
    values: { ...WORKED_VALUES, albumin: null },
  });
  assert.equal(missing.status, "missing");
  assert.equal(missing.estimate, null);
  assert.equal(missing.range, null);
  if (missing.status === "missing") {
    assert.ok(missing.missing.includes("Albumin"));
    assert.match(missing.reason, /Albumin/);
  }

  const noAge = biologicalAge({ chronologicalAge: null, values: WORKED_VALUES });
  assert.equal(noAge.status, "missing");
  if (noAge.status === "missing") assert.ok(noAge.missing.includes("your date of birth"));

  const invalid = biologicalAge({
    chronologicalAge: 40,
    values: { ...WORKED_VALUES, crp: 0 },
  });
  assert.equal(invalid.status, "invalid");
  assert.equal(invalid.estimate, null);
});

test("PhenoAge outer word obeys the 4-in-5 boundary and stays quiet inside it", () => {
  const u = 2;
  const threshold = FOUR_IN_FIVE_Z * u;
  assert.equal(outerWordForDifference(threshold, u), "Younger than your years");
  assert.equal(outerWordForDifference(threshold - 1e-9, u), null);
  assert.equal(outerWordForDifference(-threshold, u), "Older than your years");
  assert.equal(outerWordForDifference(-threshold + 1e-9, u), null);
  assert.equal(outerWordForDifference(0, u), null);

  const about = biologicalAge({
    chronologicalAge: 33,
    values: { ...WORKED_VALUES, rdw: 14.7 },
  });
  assert.equal(about.status, "ok");
  if (about.status === "ok") assert.equal(about.word, null);

  const older = biologicalAge({
    chronologicalAge: 20,
    values: { ...WORKED_VALUES, rdw: 16 },
  });
  assert.equal(older.status, "ok");
  if (older.status === "ok") assert.equal(older.word, "Older than your years");
});

test("HUNT population table interpolates linearly by age and sex", () => {
  assert.equal(populationMeanUptake("male", 40), 44);
  assert.equal(populationMeanUptake("male", 45), 42.25);
  assert.equal(populationMeanUptake("female", 40), 36);
  assert.equal(populationMeanUptake("female", 45), 34.25);
  assert.ok(populationMeanUptake("male", 20) > populationMeanUptake("male", 80));
});

function maleFitnessInputsForDifference(difference: number) {
  const age = 40;
  const waistCm = 80;
  const activityIndex = 10;
  const model = FITNESS_AGE_MODEL.male;
  const average = populationMeanUptake("male", age);
  const target = average + difference;
  const base = model.constant + model.age * age + model.waist * waistCm + model.activity * activityIndex;
  const restingHeartRate = (target - base) / model.pulse;
  return { chronologicalAge: age, sex: "male", waistCm, restingHeartRate, activityIndex };
}

test("Fitness age phrase hits every 4-in-5 band edge", () => {
  const u = FITNESS_AGE_MODEL.male.standardError;
  const threshold = FOUR_IN_FIVE_Z * u;
  assert.equal(fitnessAgePhraseForDifference(threshold, u), "Younger than your years");
  assert.equal(fitnessAgePhraseForDifference(threshold - 1e-9, u), "About your age");
  assert.equal(fitnessAgePhraseForDifference(-threshold, u), "Older than your years");
  assert.equal(fitnessAgePhraseForDifference(-threshold + 1e-9, u), "About your age");

  const younger = fitnessAge(maleFitnessInputsForDifference(threshold + 0.001));
  const aboutHigh = fitnessAge(maleFitnessInputsForDifference(threshold - 0.001));
  const older = fitnessAge(maleFitnessInputsForDifference(-threshold - 0.001));
  const aboutLow = fitnessAge(maleFitnessInputsForDifference(-threshold + 0.001));

  assert.equal(younger.status, "ok");
  if (younger.status === "ok") assert.equal(younger.phrase, "Younger than your years");
  assert.equal(aboutHigh.status, "ok");
  if (aboutHigh.status === "ok") assert.equal(aboutHigh.phrase, "About your age");
  assert.equal(older.status, "ok");
  if (older.status === "ok") assert.equal(older.phrase, "Older than your years");
  assert.equal(aboutLow.status, "ok");
  if (aboutLow.status === "ok") assert.equal(aboutLow.phrase, "About your age");
});

test("Fitness age returns missing reasons and never guesses an age", () => {
  const missing = fitnessAge({
    chronologicalAge: 40,
    sex: "male",
    waistCm: 80,
    restingHeartRate: null,
    activityIndex: 10,
  });
  assert.equal(missing.status, "missing");
  assert.equal(missing.phrase, null);
  if (missing.status === "missing") {
    assert.ok(missing.missing.includes("resting heart rate"));
    assert.match(missing.reason, /resting heart rate/);
  }

  const noSex = fitnessAge({
    chronologicalAge: 40,
    sex: "not_answered",
    waistCm: 80,
    restingHeartRate: 60,
    activityIndex: 10,
  });
  assert.equal(noSex.status, "missing");
  if (noSex.status === "missing") assert.ok(noSex.missing.includes("sex at birth"));
});
