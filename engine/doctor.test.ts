import test from "node:test";
import assert from "node:assert/strict";
import {
  DOCTOR_CODE_TTL_MS,
  DOCTOR_MAX_ATTEMPTS,
  doctorAttemptsLeft,
  doctorCodeExpiresAt,
  doctorCodeStatus,
  doctorLinkUrl,
  doctorRecordToHandoverInput,
  doctorRequestUrl,
  formatDoctorCode,
  isDoctorToken,
  normaliseDoctorCode,
  type DoctorRecord,
} from "./doctor";
import { buildHandover } from "./handover";

test("doctor codes are six digits shown 3+3", () => {
  assert.equal(normaliseDoctorCode("482 913"), "482913");
  assert.equal(normaliseDoctorCode("482-913-99"), "482913");
  assert.equal(formatDoctorCode("482913"), "482 913");
  assert.equal(formatDoctorCode("482"), "482");
  assert.equal(formatDoctorCode("482 913"), "482 913");
});

test("doctor links last 15 minutes and expire, lock and mark used", () => {
  const now = Date.parse("2026-12-18T10:00:00.000Z");
  const expiresAt = doctorCodeExpiresAt(now);
  assert.equal(expiresAt - now, DOCTOR_CODE_TTL_MS);
  assert.equal(doctorCodeStatus({ expiresAt }, now), "active");
  assert.equal(doctorCodeStatus({ expiresAt }, expiresAt), "expired");
  assert.equal(doctorCodeStatus({ expiresAt, usedAt: "2026-12-18T10:05:00.000Z" }, now), "used");
  assert.equal(
    doctorCodeStatus({ expiresAt, revokedAt: "2026-12-18T10:05:00.000Z" }, now),
    "expired",
  );
  assert.equal(
    doctorCodeStatus({ expiresAt, lockedAt: "2026-12-18T10:04:00.000Z" }, now),
    "locked",
  );
  assert.equal(doctorCodeStatus({ expiresAt, failedAttempts: DOCTOR_MAX_ATTEMPTS }, now), "locked");
  assert.equal(doctorAttemptsLeft(0), 5);
  assert.equal(doctorAttemptsLeft(4), 1);
  assert.equal(doctorAttemptsLeft(5), 0);
  assert.equal(doctorAttemptsLeft(9), 0);
});

test("doctor link and request URLs are plain and token-safe", () => {
  const token = "A".repeat(64);
  assert.equal(isDoctorToken(token), true);
  assert.equal(isDoctorToken("not-a-token"), false);
  assert.equal(doctorLinkUrl("https://pronoia.test/", token), `https://pronoia.test/doctor/${"a".repeat(64)}`);
  assert.equal(
    doctorRequestUrl("https://pronoia.test/", token),
    `https://pronoia.test/doctor/request?owner=${"a".repeat(64)}`,
  );
  assert.equal(doctorRequestUrl("https://pronoia.test/"), "https://pronoia.test/doctor/request");
});

test("doctor record converts to the handover model with Not answered rules", () => {
  const record: DoctorRecord = {
    identity: { full_name: "Ada Obi", date_of_birth: "1980-05-10", photo_url: null, sex: "female" },
    blood_group: "O+",
    pregnancy: "no",
    allergies_status: "listed",
    medications_status: "listed",
    conditions_status: "none",
    devices_status: "not_answered",
    allergies: [{ substance: "penicillin", reaction: "rash", severity: "severe" }],
    medications: [
      { generic_name: "warfarin", dose: "5 mg", frequency: "once a day", as_needed: false },
    ],
    conditions: [],
    devices: [],
    body: { height_cm: 168, weight_kg: 62.5, waist_cm: null },
    contacts: [
      {
        first_name: "Ngozi",
        phone: "+2348000000000",
        relationship: "Sister",
        kind: "contact",
        alert_order: 0,
      },
    ],
    country: "NG",
    printed_at: "2026-12-18T14:05:00.000Z",
  };
  const model = buildHandover(
    doctorRecordToHandoverInput(record, {
      localNumber: "112",
      handoverFormat: "generic",
      printedAt: "2026-12-18T14:05:00.000Z",
    }),
  );
  assert.equal(model.identity.name, "Ada Obi");
  assert.equal(model.identity.age, "46");
  assert.equal(model.bloodGroup, "O+");
  assert.equal(model.pregnancy, "No");
  assert.match(model.allergies[0], /penicillin/);
  assert.match(model.medicines[0], /warfarin/);
  assert.deepEqual(model.conditions, ["None"]);
  assert.deepEqual(model.devices, ["Not answered"]);
  assert.equal(model.body.waist, "Not answered");
  assert.match(model.contacts[0], /Ngozi/);
});
