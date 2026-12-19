import test from "node:test";
import assert from "node:assert/strict";
import {
  RESPONDER_CODE_TTL_MS,
  buildHandoverHtml,
  formatResponderCode,
  formatResponderCountdown,
  generateResponderCode,
  hashResponderCode,
  isResponderCardToken,
  normaliseResponderCode,
  responderAttemptsLeft,
  responderCodeExpiresAt,
  responderCodeFromBytes,
  responderCodeStatus,
  responderUrl,
  verifyResponderCode,
  type ResponderRecord,
} from "./responder";

test("responder codes are six digits shown 3+3", () => {
  assert.equal(responderCodeFromBytes(new Uint8Array([0, 7, 94, 97])), "482913");
  assert.equal(generateResponderCode(() => new Uint8Array([0, 7, 94, 97])), "482913");
  assert.equal(generateResponderCode(() => new Uint8Array([0, 0, 0, 0])), "000000");
  assert.equal(formatResponderCode("482913"), "482 913");
  assert.equal(formatResponderCode("482 913"), "482 913");
  assert.equal(normaliseResponderCode("482 913"), "482913");
  assert.match(generateResponderCode(), /^\d{6}$/);
});

test("responder code hashing uses a salted v1 hash and verifies", async () => {
  const salt = "00112233445566778899aabbccddeeff";
  const hashed = await hashResponderCode("482913", salt);
  assert.equal(hashed.salt, salt);
  assert.equal(hashed.hash.length, 64);
  assert.equal(hashed.stored, `v1$${salt}$${hashed.hash}`);
  assert.equal(await verifyResponderCode("482913", hashed.stored), true);
  assert.equal(await verifyResponderCode("482 913", hashed.stored), true);
  assert.equal(await verifyResponderCode("482914", hashed.stored), false);
  assert.equal(await verifyResponderCode("482913", "bad"), false);
});

test("responder code expiry and lock rules", () => {
  const now = 1_000_000;
  assert.equal(responderCodeExpiresAt(now), now + RESPONDER_CODE_TTL_MS);
  assert.equal(RESPONDER_CODE_TTL_MS, 30 * 60 * 1000);

  const expiresAt = new Date(now + 60_000).toISOString();
  assert.equal(responderCodeStatus({ expiresAt }, now), "active");
  assert.equal(responderCodeStatus({ expiresAt }, now + 60_000), "expired");
  assert.equal(responderCodeStatus({ expiresAt, usedAt: new Date(now).toISOString() }, now), "expired");
  assert.equal(responderCodeStatus({ expiresAt, lockedAt: new Date(now).toISOString() }, now), "locked");
  assert.equal(responderCodeStatus({ expiresAt, failedAttempts: 4 }, now), "active");
  assert.equal(responderCodeStatus({ expiresAt, failedAttempts: 5 }, now), "locked");
  assert.equal(responderAttemptsLeft(0), 5);
  assert.equal(responderAttemptsLeft(4), 1);
  assert.equal(responderAttemptsLeft(9), 0);
  assert.equal(formatResponderCountdown(30 * 60 * 1000), "30:00");
  assert.equal(formatResponderCountdown(61_000), "01:01");
  assert.equal(formatResponderCountdown(-1), "00:00");
});

test("responder QR URL carries only the card token", () => {
  const token = "a".repeat(64);
  const url = new URL(responderUrl("https://pronoia.test", token));
  assert.equal(url.pathname, "/responder");
  assert.equal(url.searchParams.get("t"), token);
  assert.equal(url.searchParams.get("code"), null);
  assert.equal(url.searchParams.get("urgency"), null);
  assert.equal(url.searchParams.get("what"), null);
  assert.equal(url.searchParams.get("reason"), null);
  assert.equal(isResponderCardToken(token), true);
  assert.equal(isResponderCardToken("not-a-token"), false);
});

test("handover builder uses the country format and fills gaps", () => {
  const record: ResponderRecord = {
    identity: {
      full_name: "Sam Adeyemi",
      date_of_birth: "1981-04-12",
      photo_url: null,
      sex: "male",
      country: "GB",
      birth_month: 4,
      birth_year: 1981,
    },
    blood_group: "O+",
    pregnancy: "not_answered",
    allergies_status: "listed",
    medications_status: "not_answered",
    conditions_status: "none",
    devices_status: "none",
    allergies: [{ substance: "penicillin", reaction: "rash", severity: "severe" }],
    medications: [],
    conditions: [],
    devices: [],
    body: { height_cm: 176, weight_kg: 78, waist_cm: null, height_unit: "cm", weight_unit: "kg" },
    sample: {
      signs_and_symptoms: null,
      allergies: [],
      medications: [],
      past_history: [],
      last_meal: null,
      events: [],
    },
    contacts: [],
    card: { active: true, created_at: "2026-12-01T09:00:00.000Z", revoked_at: null },
  };

  const mist = buildHandoverHtml(record, "MIST", new Date("2026-12-18T12:00:00Z"), {
    urgency: "urgent",
    what: "Bleeding, Fall",
  });
  assert.match(mist, /Pronoia handover - MIST/);
  assert.match(mist, /Sam Adeyemi/);
  assert.match(mist, /Bleeding, Fall/);
  assert.match(mist, /penicillin/);

  const at = buildHandoverHtml(record, "ATMIST", new Date("2026-12-18T12:00:00Z"));
  assert.match(at, /Age \/ time/);
  assert.match(at, /Not answered/);
});
