import test from "node:test";
import assert from "node:assert/strict";
import {
  HANDOVER_NOT_ANSWERED,
  ageAt,
  buildHandover,
  formatHandoverPrintedAt,
  type HandoverRecord,
} from "./handover";

const PRINTED_AT = new Date("2026-12-18T14:05:00.000Z");

function blankRecord(overrides: Partial<HandoverRecord> = {}): HandoverRecord {
  return {
    identity: { fullName: null, dateOfBirth: null, sex: null },
    bloodGroup: null,
    pregnancy: null,
    statuses: {
      allergies: "not_answered",
      medications: "not_answered",
      conditions: "not_answered",
      devices: "not_answered",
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
    printedAt: PRINTED_AT,
    timeZone: "UTC",
    ...overrides,
  };
}

test("handover prints Not answered for every skipped essential", () => {
  const model = buildHandover(blankRecord());
  assert.equal(model.title, "Handover report");
  assert.equal(model.identity.name, HANDOVER_NOT_ANSWERED);
  assert.equal(model.identity.dateOfBirth, HANDOVER_NOT_ANSWERED);
  assert.equal(model.identity.age, HANDOVER_NOT_ANSWERED);
  assert.equal(model.identity.sex, HANDOVER_NOT_ANSWERED);
  assert.equal(model.bloodGroup, HANDOVER_NOT_ANSWERED);
  assert.equal(model.pregnancy, HANDOVER_NOT_ANSWERED);
  assert.deepEqual(model.allergies, [HANDOVER_NOT_ANSWERED]);
  assert.deepEqual(model.medicines, [HANDOVER_NOT_ANSWERED]);
  assert.deepEqual(model.conditions, [HANDOVER_NOT_ANSWERED]);
  assert.deepEqual(model.devices, [HANDOVER_NOT_ANSWERED]);
  assert.equal(model.body.height, HANDOVER_NOT_ANSWERED);
  assert.equal(model.body.weight, HANDOVER_NOT_ANSWERED);
  assert.equal(model.body.waist, HANDOVER_NOT_ANSWERED);
  assert.deepEqual(model.contacts, [HANDOVER_NOT_ANSWERED]);
  assert.equal(model.disclaimer, "Not a diagnosis. In an emergency call 112.");
  assert.ok(model.printedAt.includes("18 Dec 2026"));
  assert.ok(model.printedAt.includes("14:05"));

  for (const section of model.sections) {
    for (const row of section.rows) {
      assert.notEqual(row.value.trim(), "", `${section.title} ${row.label} is blank`);
    }
  }
});

test("handover formats identity, body, lists and contacts", () => {
  const model = buildHandover(
    blankRecord({
      identity: { fullName: "Ada Obi", dateOfBirth: "1980-05-10", sex: "female" },
      bloodGroup: "O+",
      pregnancy: "no",
      statuses: {
        allergies: "listed",
        medications: "listed",
        conditions: "listed",
        devices: "listed",
      },
      allergies: [{ substance: "penicillin", reaction: "rash", severity: "severe" }],
      medications: [
        {
          genericName: "warfarin",
          dose: "5 mg",
          frequency: "once a day",
          asNeeded: false,
        },
      ],
      conditions: [{ name: "asthma" }],
      devices: [{ kind: "pacemaker" }],
      body: { heightCm: 168, weightKg: 62.5, waistCm: 80 },
      contacts: [
        {
          id: "c1",
          firstName: "Ada",
          phone: "+2348010347658",
          relationship: "Sister",
          kind: "contact",
          alertOrder: 0,
          createdAt: "2026-12-01T10:00:00.000Z",
        },
      ],
      handoverFormat: "MIST",
    }),
  );

  assert.equal(model.title, "MIST handover");
  assert.equal(model.identity.name, "Ada Obi");
  assert.equal(model.identity.dateOfBirth, "10 May 1980");
  assert.equal(model.identity.age, "46");
  assert.equal(model.identity.sex, "Female");
  assert.equal(model.bloodGroup, "O+");
  assert.equal(model.pregnancy, "No");
  assert.match(model.allergies[0], /penicillin/);
  assert.match(model.allergies[0], /severe/);
  assert.match(model.allergies[0], /rash/);
  assert.match(model.medicines[0], /warfarin/);
  assert.match(model.medicines[0], /5 mg/);
  assert.match(model.medicines[0], /once a day/);
  assert.deepEqual(model.conditions, ["asthma"]);
  assert.deepEqual(model.devices, ["pacemaker"]);
  assert.equal(model.body.height, "168 cm");
  assert.equal(model.body.weight, "62.5 kg");
  assert.equal(model.body.waist, "80 cm");
  assert.match(model.contacts[0], /Ada/);
  assert.match(model.contacts[0], /Sister/);
  assert.match(model.contacts[0], /\+234 801 034 7658/);
  assert.deepEqual(
    model.sections.map((section) => section.title),
    ["Mechanism", "Injuries", "Signs", "Treatment", "Emergency contacts"],
  );
});

test("handover uses ATMIST and generic layouts", () => {
  const at = buildHandover(blankRecord({ handoverFormat: "ATMIST" }));
  assert.equal(at.title, "ATMIST handover");
  assert.equal(at.sections[0]?.title, "Age / time");
  assert.equal(at.sections[0]?.rows[2]?.label, "Printed");

  const generic = buildHandover(blankRecord({ handoverFormat: "generic" }));
  assert.equal(generic.title, "Handover report");
  assert.deepEqual(
    generic.sections.map((section) => section.title),
    [
      "Identity",
      "Essentials",
      "Allergies",
      "Medicines",
      "Conditions",
      "Devices",
      "Body measurements",
      "Emergency contacts",
    ],
  );
});

test("handover age and printed date formatting", () => {
  assert.equal(ageAt("1980-05-10", PRINTED_AT), "46");
  assert.equal(ageAt("1980-12-19", PRINTED_AT), "45");
  assert.equal(ageAt(null, PRINTED_AT), HANDOVER_NOT_ANSWERED);
  assert.equal(
    formatHandoverPrintedAt(PRINTED_AT, "UTC"),
    "18 Dec 2026, 14:05 UTC",
  );
  assert.equal(formatHandoverPrintedAt("bad date", "UTC"), HANDOVER_NOT_ANSWERED);
});

test("handover shows None for a listed status with none chosen", () => {
  const model = buildHandover(
    blankRecord({
      statuses: {
        allergies: "none",
        medications: "listed",
        conditions: "none",
        devices: "none",
      },
      medications: [],
    }),
  );
  assert.deepEqual(model.allergies, ["None"]);
  assert.deepEqual(model.medicines, [HANDOVER_NOT_ANSWERED]);
  assert.deepEqual(model.conditions, ["None"]);
  assert.deepEqual(model.devices, ["None"]);
});
