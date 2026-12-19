import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVITY_MET,
  formatActivityLine,
  formatDuration,
  formatMealLine,
  formatPace,
  readQuickLog,
  type QuickLogActivity,
  type QuickLogMeal,
} from "./quick-log";
import type { CustomFood } from "../lib/meals";

function onlyActivity(text: string, weightKg: number | null = 70): QuickLogActivity {
  const result = readQuickLog(text, { weightKg });
  assert.equal(result.entries.length, 1, `expected one entry for "${text}"`);
  assert.equal(result.entries[0].kind, "activity");
  assert.deepEqual(result.unread, []);
  return result.entries[0] as QuickLogActivity;
}

function onlyMeal(text: string, customFoods: readonly CustomFood[] = []): QuickLogMeal {
  const result = readQuickLog(text, { customFoods });
  assert.equal(result.entries.length, 1, `expected one entry for "${text}"`);
  assert.equal(result.entries[0].kind, "meal");
  assert.deepEqual(result.unread, []);
  return result.entries[0] as QuickLogMeal;
}

test("ran 5 km in 28 minutes: distance, time, pace and kcal", () => {
  const entry = onlyActivity("ran 5 km in 28 minutes");
  assert.equal(entry.activity, "run");
  assert.equal(entry.label, "Run");
  assert.equal(entry.distanceKm, 5);
  assert.equal(entry.durationS, 28 * 60);
  assert.equal(entry.paceSPerKm, 336);
  assert.equal(entry.kcal, Math.round(ACTIVITY_MET.run * 70 * (28 / 60)));
  assert.equal(entry.kcal, 343);
  assert.equal(entry.sourceText, "ran 5 km in 28 minutes");
  assert.equal(
    formatActivityLine(entry),
    "Run, 5.0 km · 28:00, 5:36 per km · 343 kcal",
  );
});

test("walked 30 minutes: time and kcal, no pace without distance", () => {
  const entry = onlyActivity("walked 30 minutes");
  assert.equal(entry.activity, "walk");
  assert.equal(entry.distanceKm, null);
  assert.equal(entry.durationS, 1800);
  assert.equal(entry.paceSPerKm, null);
  assert.equal(entry.kcal, Math.round(ACTIVITY_MET.walk * 70 * 0.5));
  assert.equal(entry.kcal, 123);
});

test("cycled 12 km: distance only, no pace or kcal without time", () => {
  const entry = onlyActivity("cycled 12 km");
  assert.equal(entry.activity, "cycle");
  assert.equal(entry.distanceKm, 12);
  assert.equal(entry.durationS, null);
  assert.equal(entry.paceSPerKm, null);
  assert.equal(entry.kcal, null);
  assert.equal(formatActivityLine(entry), "Cycle, 12.0 km");
});

test("missing weight leaves kcal out but keeps pace", () => {
  const entry = onlyActivity("ran 5 km in 28 minutes", null);
  assert.equal(entry.paceSPerKm, 336);
  assert.equal(entry.kcal, null);
  assert.equal(formatActivityLine(entry), "Run, 5.0 km · 28:00, 5:36 per km");
});

test("hours and minutes stay in one activity, including 'and'", () => {
  const entry = onlyActivity("I ran 5 km in 1 hour and 30 minutes");
  assert.equal(entry.durationS, 5400);
  assert.equal(entry.paceSPerKm, 1080);
  assert.equal(entry.kcal, Math.round(ACTIVITY_MET.run * 70 * 1.5));
  assert.equal(formatDuration(entry.durationS), "1:30:00");
  assert.equal(formatPace(entry.paceSPerKm), "18:00");
});

test("shorthand 5k works", () => {
  const entry = onlyActivity("ran 5k in 28 minutes");
  assert.equal(entry.distanceKm, 5);
  assert.equal(entry.durationS, 1680);
});

test("speech mishearings and filler words are read when a distance or time follows", () => {
  const iran = onlyActivity("to the iran 12 kilometers");
  assert.equal(iran.activity, "run");
  assert.equal(iran.label, "Run");
  assert.equal(iran.distanceKm, 12);
  assert.equal(formatActivityLine(iran), "Run, 12.0 km");

  const twelve = onlyActivity("i ran twelve kilometers");
  assert.equal(twelve.activity, "run");
  assert.equal(twelve.distanceKm, 12);

  const halfHour = onlyActivity("walked for half an hour");
  assert.equal(halfHour.activity, "walk");
  assert.equal(halfHour.durationS, 30 * 60);
  assert.equal(formatDuration(halfHour.durationS ?? 0), "30:00");

  const cycled = onlyActivity("cycled 12k");
  assert.equal(cycled.activity, "cycle");
  assert.equal(cycled.distanceKm, 12);

  const swimmed = onlyActivity("i swimmed 30 minutes");
  assert.equal(swimmed.activity, "swim");
  assert.equal(swimmed.durationS, 30 * 60);
});

test("number words and spoken time phrases are read", () => {
  const walked = onlyActivity("i walked for thirty minutes");
  assert.equal(walked.activity, "walk");
  assert.equal(walked.durationS, 30 * 60);

  const hours = onlyActivity("i ran 1 hour and ten minutes");
  assert.equal(hours.activity, "run");
  assert.equal(hours.durationS, 70 * 60);
});

test("a misheard word without a distance or time stays unread", () => {
  const result = readQuickLog("to the iran");
  assert.deepEqual(result.entries, []);
  assert.deepEqual(result.unread, ["to the iran"]);

  const unknown = readQuickLog("purple elephant");
  assert.deepEqual(unknown.entries, []);
  assert.deepEqual(unknown.unread, ["purple elephant"]);
});

test("2 eggs: portion and energy", () => {
  const entry = onlyMeal("2 eggs");
  assert.equal(entry.description, "2 eggs");
  assert.equal(entry.kcal, 140);
  assert.equal(entry.proteinG, 12);
  assert.equal(entry.carbsG, 1);
  assert.equal(entry.fatG, 10);
  assert.equal(formatMealLine(entry), "2 eggs · 140 kcal");
});

test("a bowl of rice: portion with a unit", () => {
  const entry = onlyMeal("a bowl of rice");
  assert.equal(entry.description, "1 bowl of rice");
  assert.equal(entry.kcal, 260);
});

test("one banana: count word", () => {
  const entry = onlyMeal("one banana");
  assert.equal(entry.description, "1 banana");
  assert.equal(entry.kcal, 105);
});

test("meal filler words are understood", () => {
  const entry = onlyMeal("I had 2 eggs for breakfast");
  assert.equal(entry.description, "2 eggs");
  assert.equal(entry.kcal, 140);
});

const STEW: CustomFood = {
  id: "c1",
  name: "Mum's stew",
  portionLabel: "1 bowl",
  portionGrams: 350,
  kcal: 320,
  proteinG: null,
  carbsG: 28,
  fatG: null,
};

test("the owner's own food matches whole words and keeps unknown macros null", () => {
  const entry = onlyMeal("I had mum's STEW for lunch", [STEW]);
  assert.equal(entry.description, "1 bowl of Mum's stew");
  assert.equal(entry.kcal, 320);
  assert.equal(entry.proteinG, null);
  assert.equal(entry.carbsG, 28);
  assert.equal(entry.fatG, null);
  assert.equal(formatMealLine(entry), "1 bowl of Mum's stew · 320 kcal");
});

test("the owner's own food needs a whole word and can scale with a count", () => {
  const dahl: CustomFood = {
    id: "c2",
    name: "dahl",
    portionLabel: "1 cup",
    portionGrams: 250,
    kcal: 180,
    proteinG: 9,
    carbsG: 24,
    fatG: 4,
  };
  const two = onlyMeal("2 dahl", [dahl]);
  assert.equal(two.description, "2 cups of dahl");
  assert.equal(two.kcal, 360);

  const result = readQuickLog("dahlia", { customFoods: [dahl] });
  assert.deepEqual(result.entries, []);
  assert.deepEqual(result.unread, ["dahlia"]);
});

test("the owner's own food wins over a built-in food with the same name", () => {
  const rice: CustomFood = {
    id: "c3",
    name: "rice",
    portionLabel: "1 bowl",
    portionGrams: 200,
    kcal: 999,
    proteinG: null,
    carbsG: 10,
    fatG: null,
  };
  const entry = onlyMeal("rice", [rice]);
  assert.equal(entry.description, "1 bowl of rice");
  assert.equal(entry.kcal, 999);
  assert.equal(entry.proteinG, null);
});

test("one sentence splits into entries and keeps unread text exact", () => {
  const result = readQuickLog(
    "ran 5 km in 28 minutes, 2 eggs and a bowl of rice for lunch, slept six hours",
    { weightKg: 70 },
  );
  assert.equal(result.entries.length, 3);
  assert.equal(result.entries[0].kind, "activity");
  assert.equal(result.entries[1].kind, "meal");
  assert.equal(result.entries[2].kind, "meal");
  assert.deepEqual(result.unread, ["slept six hours"]);
  assert.equal(result.sourceText, "ran 5 km in 28 minutes, 2 eggs and a bowl of rice for lunch, slept six hours");
});

test("unknown food and unclear activity come back unread, never guessed", () => {
  const result = readQuickLog("mystery sauce, danced badly");
  assert.deepEqual(result.entries, []);
  assert.deepEqual(result.unread, ["mystery sauce", "danced badly"]);
});

test("activity with a verb but no distance or time is unread", () => {
  const result = readQuickLog("walked to the shop");
  assert.deepEqual(result.entries, []);
  assert.deepEqual(result.unread, ["walked to the shop"]);
});

test("empty sentence returns nothing", () => {
  assert.deepEqual(readQuickLog("   "), { entries: [], unread: [], sourceText: "" });
});
