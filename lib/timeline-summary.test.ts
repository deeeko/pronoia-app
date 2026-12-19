import test from "node:test";
import assert from "node:assert/strict";
import {
  TIMELINE_FILTERS,
  toTimelineItem,
  type TimelineContext,
  type TimelineRow,
} from "./timeline";
import { activityTimelineSummary, mealTimelineSummary } from "./timeline-summary";

const CONTEXT: TimelineContext = {
  counts: { allergies: 2, medications: 1, conditions: 0, devices: 0 },
  sharing: {
    blood_group: true,
    allergies: true,
    medications: false,
    conditions: false,
    devices: false,
    pregnancy: false,
  },
};

function item(kind: string, summary: string | null = null, detail: string | null = null) {
  const row: TimelineRow = {
    id: `${kind}-1`,
    at: "2026-12-18T10:00:00.000Z",
    kind,
    summary,
    detail,
  };
  return toTimelineItem(row, CONTEXT);
}

test("activity timeline summary includes the label, distance and duration", () => {
  assert.equal(
    activityTimelineSummary({ activity: "run", distanceKm: 5, durationS: 28 * 60 }),
    "Run, 5.0 km · 28:00",
  );
  assert.equal(
    activityTimelineSummary({ activity: "cycle", distanceKm: 12, durationS: null }),
    "Cycle, 12.0 km",
  );
  assert.equal(
    activityTimelineSummary({ activity: "walk", distanceKm: null, durationS: 30 * 60 }),
    "Walk, 30:00",
  );
  assert.equal(
    activityTimelineSummary({ activity: "run", distanceKm: null, durationS: null }),
    "Run",
  );
  assert.equal(
    activityTimelineSummary({ activity: "run", distanceKm: 5, durationS: 5400 }),
    "Run, 5.0 km · 1:30:00",
  );
});

test("meal timeline summary uses the meal description", () => {
  assert.equal(mealTimelineSummary("2 eggs"), "2 eggs");
  assert.equal(mealTimelineSummary("  1 bowl of rice  "), "1 bowl of rice");
});

test("timeline filters include every group", () => {
  assert.deepEqual(
    TIMELINE_FILTERS.map((filter) => [filter.key, filter.label]),
    [
      ["all", "All"],
      ["daily", "Daily"],
      ["record", "Record"],
      ["emergencies", "Emergencies and drills"],
      ["card_scans", "Card scans"],
      ["lab_reports", "Lab reports"],
    ],
  );
});

test("timeline wording, filter, icon and link for every event kind", () => {
  const consent = item("consent", "Consent given");
  assert.equal(consent.title, "You joined Pronoia");
  assert.equal(consent.detail, "Record · consent given");
  assert.equal(consent.group, "record");
  assert.equal(consent.icon, "record");
  assert.equal(consent.href, "/app/record");

  const withdrawn = item("consent", "Consent withdrawn");
  assert.equal(withdrawn.title, "You withdrew consent");
  assert.equal(withdrawn.detail, "Record · consent withdrawn");

  const profile = item("profile", "Who you are saved");
  assert.equal(profile.title, "Who you are saved");
  assert.equal(profile.group, "record");
  assert.equal(profile.icon, "record");
  assert.equal(profile.href, "/app/record");

  const body = item("body", "Body measures saved");
  assert.equal(body.title, "Body measures saved");
  assert.equal(body.group, "record");
  assert.equal(body.icon, "record");

  const essentials = item("essentials", "Emergency essentials saved");
  assert.equal(essentials.title, "Emergency essentials saved");
  assert.equal(essentials.detail, "Record · 2 allergies and 1 medicine");
  assert.equal(essentials.group, "record");

  const made = item("card", "Emergency card made");
  assert.equal(made.title, "Your emergency card was made");
  assert.equal(made.detail, "Shows blood group and allergies");
  assert.equal(made.tone, "card");
  assert.equal(made.icon, "card");
  assert.equal(made.group, "record");
  assert.equal(made.href, "/app/record");

  const revoked = item("card", "Emergency card revoked");
  assert.equal(revoked.title, "Your emergency card was revoked");
  assert.equal(revoked.detail, "Record · old code stopped working");

  const replaced = item("card", "Emergency card replaced");
  assert.equal(replaced.title, "Your emergency card was replaced");
  assert.equal(replaced.detail, "Record · new code made");

  const activity = item("activity", "Run, 5.0 km · 28:00");
  assert.equal(activity.title, "Run, 5.0 km · 28:00");
  assert.equal(activity.group, "daily");
  assert.equal(activity.icon, "activity");
  assert.equal(activity.href, "/app/daily");

  const meal = item("meal", "2 eggs");
  assert.equal(meal.title, "2 eggs");
  assert.equal(meal.group, "daily");
  assert.equal(meal.icon, "meal");
  assert.equal(meal.href, "/app/daily");

  const drill = item("drill", "Practice drill", "took 45 s");
  assert.equal(drill.title, "Practice drill");
  assert.equal(drill.detail, "Drill · took 45 s");
  assert.equal(drill.group, "emergencies");
  assert.equal(drill.icon, "drill");
  assert.equal(drill.href, "/app/emergency");

  const emergency = item("emergency", "Emergency check: chest pain");
  assert.equal(emergency.title, "Emergency check: chest pain");
  assert.equal(emergency.group, "emergencies");
  assert.equal(emergency.icon, "emergency");
  assert.equal(emergency.href, "/app/emergency");

  for (const summary of [
    "Someone opened your emergency card.",
    "A response team member opened your card.",
    "A responder opened your record with a code.",
    "A doctor opened your record with a code.",
  ]) {
    const scan = item("card_scan", summary);
    assert.equal(scan.title, summary);
    assert.equal(scan.group, "card_scans");
    assert.equal(scan.icon, "scan");
    assert.equal(scan.href, "/app/settings/privacy#access-log");
  }

  const lab = item("lab_report", "Lab result added: HbA1c");
  assert.equal(lab.title, "Lab result added: HbA1c");
  assert.equal(lab.group, "lab_reports");
  assert.equal(lab.icon, "lab");
  assert.equal(lab.href, "/app/record");

  const unknown = item("some_future_kind");
  assert.equal(unknown.title, "Record update");
  assert.equal(unknown.title.includes("some_future_kind"), false);
  assert.equal(unknown.group, "record");
  assert.equal(unknown.icon, "record");
});

test("timeline marks only unseen card scans and emergency checks as unseen", () => {
  const base = { at: "2026-12-18T10:00:00.000Z", summary: "Emergency check: chest pain" };
  const unseen = toTimelineItem(
    { id: "u1", kind: "emergency", seen_at: null, ...base },
    CONTEXT,
  );
  assert.equal(unseen.unseen, true);
  const seen = toTimelineItem(
    { id: "u2", kind: "emergency", seen_at: "2026-12-18T10:05:00.000Z", ...base },
    CONTEXT,
  );
  assert.equal(seen.unseen, false);
  const own = toTimelineItem(
    {
      id: "u3",
      at: "2026-12-18T10:00:00.000Z",
      kind: "meal",
      summary: "2 eggs",
      seen_at: null,
    },
    CONTEXT,
  );
  assert.equal(own.unseen, false);
});
