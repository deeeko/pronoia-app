import test from "node:test";
import assert from "node:assert/strict";
import { buildHandover } from "./handover";
import {
  buildMailto,
  handoverToPlainText,
  isValidEmail,
  MAILTO_MAX_LENGTH,
  normaliseEmail,
  TRUNCATION_NOTE,
} from "./mail";

const MODEL = buildHandover({
  identity: {
    fullName: "Ada Obi",
    dateOfBirth: "1980-05-10",
    sex: "female",
  },
  bloodGroup: null,
  pregnancy: null,
  statuses: {
    allergies: null,
    medications: null,
    conditions: null,
    devices: null,
  },
  allergies: [],
  medications: [],
  conditions: [],
  devices: [],
  body: { heightCm: null, weightKg: null, waistCm: null },
  contacts: [],
  homeCountry: "NG",
  localNumber: "112",
  handoverFormat: "generic",
  printedAt: new Date("2026-12-18T10:00:00Z"),
  timeZone: "UTC",
});

test("email validation accepts a basic address and rejects bad ones", () => {
  assert.equal(isValidEmail("doctor@example.com"), true);
  assert.equal(isValidEmail("  doctor+clinic@example.co.uk  "), true);
  assert.equal(normaliseEmail("  doctor@example.com  "), "doctor@example.com");
  for (const bad of ["", "doctor", "doctor@", "@example.com", "doctor@example", "doc tor@example.com", null]) {
    assert.equal(isValidEmail(bad), false);
  }
});

test("the plain-text summary keeps Not answered and the disclaimer", () => {
  const text = handoverToPlainText(MODEL);
  assert.match(text, /^Handover report/);
  assert.match(text, /Name: Ada Obi/);
  assert.match(text, /Date of birth: 10 May 1980/);
  assert.match(text, /Allergies: Not answered/);
  assert.match(text, /Medicines: Not answered/);
  assert.match(text, /Not a diagnosis\. In an emergency call 112\./);
});

test("the mailto builder encodes the address, subject and body", () => {
  const summary = "Name: Ada Obi\nAllergies: Not answered\nA & B + C";
  const result = buildMailto({
    to: "doctor+clinic@example.com",
    ownerName: "Ada Obi",
    summary,
  });
  assert.ok(result);
  assert.equal(result.truncated, false);
  assert.equal(result.subject, "Pronoia health summary for Ada Obi");
  assert.equal(result.body, summary);

  const [head, query] = result.url.split("?");
  assert.equal(head, "mailto:doctor%2Bclinic@example.com");
  assert.equal(decodeURIComponent(head.slice("mailto:".length)), "doctor+clinic@example.com");
  const params = new URLSearchParams(query);
  assert.equal(params.get("subject"), "Pronoia health summary for Ada Obi");
  assert.equal(params.get("body"), summary);
  assert.ok(result.url.includes("%0A"));
  assert.ok(result.url.includes("%20"));
  assert.ok(result.url.includes("%26"));
  assert.ok(result.url.includes("%2B"));
});

test("the mailto builder returns null for an invalid email", () => {
  assert.equal(buildMailto({ to: "not-an-email", ownerName: "Ada", summary: "x" }), null);
  assert.equal(buildMailto({ to: "", ownerName: "Ada", summary: "x" }), null);
});

test("a long summary is truncated safely and says where the full file is", () => {
  const summary = Array.from({ length: 160 }, (_, index) => `Line ${index + 1}: some health detail.`).join(
    "\n",
  );
  const result = buildMailto({
    to: "doctor@example.com",
    ownerName: "Ada Obi",
    summary,
  });
  assert.ok(result);
  assert.equal(result.truncated, true);
  assert.ok(result.url.length <= MAILTO_MAX_LENGTH);
  assert.ok(result.body.length < summary.length);
  assert.ok(result.body.endsWith(TRUNCATION_NOTE));
  assert.match(result.body, /full summary is available in the file pronoia-summary\.txt/);

  const params = new URLSearchParams(result.url.split("?")[1]);
  assert.equal(params.get("body"), result.body);
});
