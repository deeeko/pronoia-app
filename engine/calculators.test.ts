import test from "node:test";
import assert from "node:assert/strict";
import {
  CALCULATOR_DISCLAIMER,
  GCS_BAND_LABELS,
  evaluateGcs,
  evaluateParkland,
  evaluateRts,
  evaluateShockIndex,
  gcsBand,
  rtsBand,
  shockIndexBand,
  tbsaFromRuleOfNines,
  TBSA_AREA_KEYS,
  type TbsaAgeGroup,
} from "./calculators";

test("GCS totals and bands at every edge", () => {
  const total = (eye: number, verbal: number, motor: number) => evaluateGcs({ eye, verbal, motor });
  assert.equal(total(4, 5, 6).value, 15);
  assert.equal(total(4, 5, 6).band, "mild");
  assert.equal(total(4, 4, 5).value, 13);
  assert.equal(total(4, 4, 5).band, "mild");
  assert.equal(total(3, 4, 5).value, 12);
  assert.equal(total(3, 4, 5).band, "moderate");
  assert.equal(total(2, 3, 4).value, 9);
  assert.equal(total(2, 3, 4).band, "moderate");
  assert.equal(total(2, 2, 4).value, 8);
  assert.equal(total(2, 2, 4).band, "severe");
  assert.equal(total(1, 1, 1).value, 3);
  assert.equal(total(1, 1, 1).band, "severe");
  assert.equal(gcsBand(8), "severe");
  assert.equal(gcsBand(9), "moderate");
  assert.equal(gcsBand(12), "moderate");
  assert.equal(gcsBand(13), "mild");
  assert.equal(GCS_BAND_LABELS.severe, "Severe (8 or less)");
});

test("GCS has no total when a part is not testable or missing", () => {
  const notTestable = evaluateGcs({ eye: "not_testable", verbal: 4, motor: 5 });
  assert.equal(notTestable.status, "incomplete");
  assert.equal(notTestable.value, null);
  assert.equal(notTestable.band, null);
  assert.equal(notTestable.parts[0].status, "not_testable");
  assert.match(notTestable.reason ?? "", /not testable/i);
  assert.match(notTestable.reason ?? "", /Eye opening/i);

  const missing = evaluateGcs({ eye: 4, verbal: null, motor: 5 });
  assert.equal(missing.status, "incomplete");
  assert.equal(missing.value, null);
  assert.equal(missing.band, null);
  assert.equal(missing.parts[1].status, "missing");
  assert.match(missing.reason ?? "", /not chosen/i);
  assert.equal(missing.disclaimer, CALCULATOR_DISCLAIMER);
});

test("Revised Trauma Score coded ranges and weighted sum", () => {
  const normal = evaluateRts({ gcs: 15, systolicBp: 120, respiratoryRate: 18 });
  assert.equal(normal.status, "ok");
  assert.equal(normal.value, 7.8408);
  assert.equal(normal.band, "normal");
  assert.deepEqual(normal.coded, { gcs: 4, systolicBp: 4, respiratoryRate: 4 });

  const mixed = evaluateRts({ gcs: 13, systolicBp: 89, respiratoryRate: 9 });
  assert.equal(mixed.value, 6.5266);
  assert.equal(mixed.band, "mild");
  assert.deepEqual(mixed.coded, { gcs: 4, systolicBp: 3, respiratoryRate: 2 });

  assert.equal(evaluateRts({ gcs: 12, systolicBp: 90, respiratoryRate: 29 }).coded?.gcs, 3);
  assert.equal(evaluateRts({ gcs: 9, systolicBp: 76, respiratoryRate: 10 }).coded?.systolicBp, 3);
  assert.equal(evaluateRts({ gcs: 8, systolicBp: 75, respiratoryRate: 30 }).coded?.gcs, 2);
  assert.equal(evaluateRts({ gcs: 6, systolicBp: 50, respiratoryRate: 6 }).coded?.respiratoryRate, 2);
  assert.equal(evaluateRts({ gcs: 5, systolicBp: 49, respiratoryRate: 5 }).coded?.gcs, 1);
  assert.equal(evaluateRts({ gcs: 4, systolicBp: 1, respiratoryRate: 1 }).coded?.systolicBp, 1);
  assert.equal(evaluateRts({ gcs: 3, systolicBp: 0, respiratoryRate: 0 }).coded?.gcs, 0);
  assert.equal(evaluateRts({ gcs: 3, systolicBp: 0, respiratoryRate: 0 }).value, 0);

  assert.equal(rtsBand(7.8408), "normal");
  assert.equal(rtsBand(6), "mild");
  assert.equal(rtsBand(5.9999), "moderate");
  assert.equal(rtsBand(4), "moderate");
  assert.equal(rtsBand(3.9999), "severe");
});

test("Revised Trauma Score missing and out-of-range inputs do not compute", () => {
  const missing = evaluateRts({ gcs: null, systolicBp: 120, respiratoryRate: 18 });
  assert.equal(missing.status, "missing");
  assert.equal(missing.value, null);
  assert.equal(missing.band, null);
  assert.deepEqual(missing.missing, ["GCS"]);

  const none = evaluateRts({ gcs: null, systolicBp: null, respiratoryRate: null });
  assert.equal(none.status, "missing");
  assert.deepEqual(none.missing, ["GCS", "systolic blood pressure", "respiratory rate"]);

  const out = evaluateRts({ gcs: 2, systolicBp: 120, respiratoryRate: 18 });
  assert.equal(out.status, "out_of_range");
  assert.equal(out.value, null);
  assert.match(out.reason ?? "", /3 to 15/);
});

test("Shock index normal range and concern threshold edges", () => {
  const at = (heartRate: number, systolicBp: number) =>
    evaluateShockIndex({ heartRate, systolicBp });

  assert.equal(at(49, 100).value, 0.49);
  assert.equal(at(49, 100).band, "below");
  assert.equal(at(50, 100).value, 0.5);
  assert.equal(at(50, 100).band, "normal");
  assert.equal(at(70, 100).value, 0.7);
  assert.equal(at(70, 100).band, "normal");
  assert.equal(at(71, 100).value, 0.71);
  assert.equal(at(71, 100).band, "above");
  assert.equal(at(89, 100).value, 0.89);
  assert.equal(at(89, 100).band, "above");
  assert.equal(at(90, 100).value, 0.9);
  assert.equal(at(90, 100).band, "concern");
  assert.equal(at(120, 80).value, 1.5);
  assert.equal(at(120, 80).band, "concern");
  assert.equal(shockIndexBand(0.7), "normal");
  assert.equal(shockIndexBand(0.71), "above");
  assert.equal(shockIndexBand(0.9), "concern");
});

test("Shock index missing and zero blood pressure do not compute", () => {
  const missing = evaluateShockIndex({ heartRate: 80, systolicBp: null });
  assert.equal(missing.status, "missing");
  assert.equal(missing.value, null);
  assert.equal(missing.band, null);
  assert.deepEqual(missing.missing, ["systolic blood pressure"]);

  const zero = evaluateShockIndex({ heartRate: 80, systolicBp: 0 });
  assert.equal(zero.status, "out_of_range");
  assert.equal(zero.value, null);
  assert.match(zero.reason ?? "", /above 0/);
});

test("Parkland formula splits the first 24 hours in half", () => {
  const result = evaluateParkland({ weightKg: 70, tbsaPercent: 20 });
  assert.equal(result.status, "ok");
  assert.equal(result.value, 5600);
  assert.equal(result.unit, "mL");
  assert.equal(result.band, "First 24 hours");
  assert.equal(result.first8hMl, 2800);
  assert.equal(result.next16hMl, 2800);
  assert.equal(result.disclaimer, CALCULATOR_DISCLAIMER);
  assert.match(result.source, /Baxter/);

  const rounded = evaluateParkland({ weightKg: 70.2, tbsaPercent: 13.5 });
  assert.equal(rounded.value, 3791);
  assert.equal((rounded.first8hMl ?? 0) + (rounded.next16hMl ?? 0), 3791);
});

test("Parkland and TBSA never compute with missing or invalid inputs", () => {
  const missing = evaluateParkland({ weightKg: null, tbsaPercent: 20 });
  assert.equal(missing.status, "missing");
  assert.equal(missing.value, null);
  assert.equal(missing.band, null);
  assert.deepEqual(missing.missing, ["body weight"]);

  const bad = evaluateParkland({ weightKg: 70, tbsaPercent: 101 });
  assert.equal(bad.status, "out_of_range");
  assert.equal(bad.value, null);

  for (const ageGroup of ["adult", "child"] as TbsaAgeGroup[]) {
    assert.equal(tbsaFromRuleOfNines(ageGroup, TBSA_AREA_KEYS), 100);
  }
  assert.equal(tbsaFromRuleOfNines("adult", ["head", "leftArm"]), 18);
  assert.equal(tbsaFromRuleOfNines("child", ["head", "leftLeg"]), 31.5);
  assert.equal(tbsaFromRuleOfNines("adult", ["head", "head"]), 9);
});
