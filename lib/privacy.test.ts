import test from "node:test";
import assert from "node:assert/strict";
import {
  isCardVisibility,
  isProtectedPublicCard,
  protectedCardPayload,
  publicEssentialsFromRecord,
} from "./card-access";
import {
  buildContactInsertPayload,
  formatPhone,
  isValidPhone,
  nextAlertOrder,
  orderContacts,
  reorderContacts,
  splitPhone,
  toE164,
  type EmergencyContact,
} from "./contacts";
import { EXPORT_CARD_COLUMNS, buildExportDocument } from "./export";
import {
  isTeamInviteToken,
  teamInviteFromRow,
  teamInviteStatusLabel,
  teamInviteUrl,
} from "./team";

const CONTACTS: EmergencyContact[] = [
  {
    id: "c",
    firstName: "Chidi",
    phone: "0800 000 0003",
    relationship: "Brother",
    kind: "contact",
    alertOrder: 2,
    createdAt: "2026-12-17T10:02:00.000Z",
  },
  {
    id: "a",
    firstName: "Ada",
    phone: "0800 000 0001",
    relationship: "Sister",
    kind: "contact",
    alertOrder: 0,
    createdAt: "2026-12-17T10:00:00.000Z",
  },
  {
    id: "b",
    firstName: "Bola",
    phone: "0800 000 0002",
    relationship: "Friend",
    kind: "contact",
    alertOrder: 1,
    createdAt: "2026-12-17T10:01:00.000Z",
  },
];

test("contacts order by alert order", () => {
  assert.deepEqual(
    orderContacts(CONTACTS).map((contact) => contact.firstName),
    ["Ada", "Bola", "Chidi"],
  );
  assert.equal(nextAlertOrder(CONTACTS), 3);
  assert.equal(nextAlertOrder([]), 0);
});

test("reordering swaps one contact and renumbers from zero", () => {
  const movedUp = reorderContacts(CONTACTS, "b", "up");
  assert.deepEqual(
    movedUp.map((contact) => `${contact.alertOrder}:${contact.firstName}`),
    ["0:Bola", "1:Ada", "2:Chidi"],
  );
  const atTop = reorderContacts(CONTACTS, "a", "up");
  assert.deepEqual(
    atTop.map((contact) => contact.firstName),
    ["Ada", "Bola", "Chidi"],
  );
  const atBottom = reorderContacts(CONTACTS, "c", "down");
  assert.deepEqual(
    atBottom.map((contact) => contact.firstName),
    ["Ada", "Bola", "Chidi"],
  );
});

test("phone numbers become E.164 and format for display", () => {
  assert.equal(toE164("NG", "080103476588"), "+23480103476588");
  assert.equal(toE164("NG", "0810 347 6588"), "+2348103476588");
  assert.equal(toE164("NG", "0810-347-6588"), "+2348103476588");
  assert.equal(toE164("+44", "07911-123456"), "+447911123456");
  assert.equal(toE164("NG", "+234 801 034 7658"), "+2348010347658");
  assert.equal(toE164("ZZ", "08010347658"), "");

  assert.equal(formatPhone("+2348010347658"), "+234 801 034 7658");
  assert.equal(formatPhone("+2348103476588"), "+234 810 347 6588");
  assert.equal(formatPhone("+447911123456"), "+44 791 112 3456");
  assert.equal(formatPhone("08010347658"), "08010347658");

  assert.deepEqual(splitPhone("+2348010347658", "NG"), {
    callingCode: "+234",
    localNumber: "8010347658",
  });
  assert.deepEqual(splitPhone("08103476588", "NG"), {
    callingCode: "+234",
    localNumber: "08103476588",
  });
});

test("phone validation checks E.164 length and characters", () => {
  assert.equal(isValidPhone("+2348010347658"), true);
  assert.equal(isValidPhone("+1234567"), true);
  assert.equal(isValidPhone("+123456789012345"), true);
  assert.equal(isValidPhone("+123456"), false);
  assert.equal(isValidPhone("+1234567890123456"), false);
  assert.equal(isValidPhone("2348010347658"), false);
  assert.equal(isValidPhone("+234abc"), false);
  assert.equal(isValidPhone("+02345678"), false);
  assert.equal(isValidPhone(""), false);
});

test("contact insert payload uses the stored columns and E.164 phone", () => {
  const payload = buildContactInsertPayload("owner-1", {
    firstName: "Drake",
    phone: "+2348103476588",
    relationship: "Doctor",
    kind: "doctor",
    alertOrder: 0,
  });
  assert.deepEqual(payload, {
    owner_id: "owner-1",
    first_name: "Drake",
    phone: "+2348103476588",
    relationship: "Doctor",
    kind: "doctor",
    alert_order: 0,
  });
  assert.equal(
    buildContactInsertPayload("owner-1", {
      firstName: "Ada",
      phone: "+2348000000000",
      kind: "contact",
      alertOrder: 2,
    }).relationship,
    null,
  );
});

test("export shape has the expected parts and no card token column", () => {
  const doc = buildExportDocument(
    {
      identity: { full_name: "Ada Obi", email: "ada@example.com" },
      profile: { home_country: "NG" },
      body_metrics: { weight_kg: 70 },
      essentials: { allergies: [], medications: [], conditions: [], devices: [] },
      sharing_choices: { share_blood_group: true },
      person_settings: { goal: "maintain" },
      activity_log: [],
      meal_log: [],
      emergency_cards: [{ id: "card-1", created_at: "2026-12-01T10:00:00.000Z" }],
      timeline_events: [],
      consents: [],
      emergency_contacts: [],
    },
    "2026-12-17T12:00:00.000Z",
  );
  assert.equal(doc.version, 1);
  assert.equal(doc.app, "Pronoia");
  assert.equal(doc.exported_at, "2026-12-17T12:00:00.000Z");
  assert.deepEqual(Object.keys(doc), [
    "version",
    "app",
    "exported_at",
    "identity",
    "profile",
    "body_metrics",
    "essentials",
    "sharing_choices",
    "person_settings",
    "activity_log",
    "meal_log",
    "emergency_cards",
    "timeline_events",
    "consents",
    "emergency_contacts",
  ]);
  assert.equal(EXPORT_CARD_COLUMNS.includes("token"), false);
});

test("protected card payload has no name, contact or medical details", () => {
  const payload = protectedCardPayload({
    country: "NG",
    card_created_at: "2026-12-01T10:00:00.000Z",
    has_essentials: true,
  });
  assert.deepEqual(payload, {
    first_name: null,
    country: "NG",
    card_created_at: "2026-12-01T10:00:00.000Z",
    essentials: [],
    protected: true,
    has_essentials: true,
  });
  assert.deepEqual(Object.keys(payload), [
    "first_name",
    "country",
    "card_created_at",
    "essentials",
    "protected",
    "has_essentials",
  ]);
  assert.equal("contact" in payload, false);
  assert.equal(isProtectedPublicCard(payload), true);
  assert.equal(
    protectedCardPayload({
      country: "NG",
      card_created_at: "2026-12-01T10:00:00.000Z",
      has_essentials: false,
    }).has_essentials,
    false,
  );
  assert.equal(isCardVisibility("protected"), true);
  assert.equal(isCardVisibility("open"), true);
  assert.equal(isCardVisibility("private"), false);
});

test("unlocked responder record becomes card-front essentials in order", () => {
  const essentials = publicEssentialsFromRecord({
    blood_group: "O+",
    pregnancy: "no",
    allergies_status: "listed",
    medications_status: "none",
    conditions_status: "not_answered",
    devices_status: "listed",
    allergies: [{ substance: "penicillin" }],
    medications: [],
    conditions: [],
    devices: [{ kind: "pacemaker" }],
  });
  assert.deepEqual(essentials, [
    { key: "blood_group", value: "O+" },
    { key: "allergies", status: "listed", names: ["penicillin"] },
    { key: "medications", status: "none", names: [] },
    { key: "conditions", status: "not_answered", names: [] },
    { key: "devices", status: "listed", names: ["pacemaker"] },
    { key: "pregnancy", value: "no" },
  ]);
});

test("response team invite helpers validate tokens and show status", () => {
  assert.equal(isTeamInviteToken("a".repeat(64)), true);
  assert.equal(isTeamInviteToken("not-a-token"), false);
  assert.equal(teamInviteUrl("https://pronoia.test/", "A".repeat(64)), `https://pronoia.test/team/${"a".repeat(64)}`);
  assert.equal(teamInviteStatusLabel("invited"), "Invited");
  assert.equal(teamInviteStatusLabel("confirmed"), "Confirmed");
  assert.equal(teamInviteStatusLabel("removed"), "Removed");
  const invite = teamInviteFromRow({
    id: "invite-1",
    contact_id: "contact-1",
    token: "b".repeat(64),
    status: "confirmed",
    responded_at: "2026-12-17T10:00:00.000Z",
    created_at: "2026-12-16T10:00:00.000Z",
  });
  assert.deepEqual(invite, {
    id: "invite-1",
    contactId: "contact-1",
    token: "b".repeat(64),
    status: "confirmed",
    respondedAt: "2026-12-17T10:00:00.000Z",
    createdAt: "2026-12-16T10:00:00.000Z",
  });
  assert.equal(
    teamInviteFromRow({
      id: "invite-2",
      contact_id: "contact-1",
      token: "bad",
      status: "invited",
      responded_at: null,
      created_at: "2026-12-16T10:00:00.000Z",
    }),
    null,
  );
});
