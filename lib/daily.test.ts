import test from "node:test";
import assert from "node:assert/strict";
import { activityKcal, activityPace } from "../engine/quick-log";
import {
  cleanActivityInput,
  formatDistance,
  formatPaceForUnit,
  groupActivitiesByDay,
  mealTotals,
  portionNutrition,
  searchFoodCatalog,
  searchFoods,
  weekActivityMinutes,
  type ActivityLogEntry,
  type MealLogEntry,
} from "./daily";
import {
  FOODS,
  cleanCustomFoodInput,
  customFoodToFood,
  findFood,
  type CustomFood,
} from "./meals";

test("weekly minutes count only Monday to Sunday and sum durations", () => {
  const now = new Date(2026, 11, 17, 12, 0, 0);
  const activities = [
    { created_at: new Date(2026, 11, 14, 9, 0).toISOString(), duration_s: 28 * 60 },
    { created_at: new Date(2026, 11, 16, 18, 0).toISOString(), duration_s: 30 * 60 },
    { created_at: new Date(2026, 11, 17, 7, 0).toISOString(), duration_s: null },
    { created_at: new Date(2026, 11, 13, 9, 0).toISOString(), duration_s: 60 * 60 },
    { created_at: new Date(2026, 11, 21, 9, 0).toISOString(), duration_s: 45 * 60 },
  ];
  assert.equal(weekActivityMinutes(activities, now), 58);
});

test("weekly minutes start on Monday morning", () => {
  const monday = new Date(2026, 11, 14, 0, 0, 0);
  const sunday = new Date(2026, 11, 20, 23, 59, 0);
  const activities = [
    { created_at: monday.toISOString(), duration_s: 10 * 60 },
    { created_at: sunday.toISOString(), duration_s: 15 * 60 },
    { created_at: "bad", duration_s: 99 * 60 },
  ];
  assert.equal(weekActivityMinutes(activities, new Date(2026, 11, 17, 12, 0)), 25);
});

test("meal totals add known macros and leave missing ones null", () => {
  const meals: MealLogEntry[] = [
    {
      id: "1",
      description: "2 eggs",
      kcal: 140,
      proteinG: 12,
      carbsG: 1,
      fatG: 10,
      createdAt: "2026-12-17T08:00:00.000Z",
    },
    {
      id: "2",
      description: "1 bowl of rice",
      kcal: 260,
      proteinG: 5.4,
      carbsG: 56,
      fatG: 0.6,
      createdAt: "2026-12-17T12:00:00.000Z",
    },
    {
      id: "3",
      description: "Water",
      kcal: null,
      proteinG: null,
      carbsG: null,
      fatG: null,
      createdAt: "2026-12-17T13:00:00.000Z",
    },
  ];
  assert.deepEqual(mealTotals(meals), { kcal: 400, proteinG: 17.4, carbsG: 57, fatG: 10.6 });
  assert.deepEqual(mealTotals([]), { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 });

  const onlyUnknown: MealLogEntry[] = [
    {
      id: "4",
      description: "Water",
      kcal: null,
      proteinG: null,
      carbsG: null,
      fatG: null,
      createdAt: "2026-12-17T13:00:00.000Z",
    },
  ];
  assert.deepEqual(mealTotals(onlyUnknown), {
    kcal: 0,
    proteinG: null,
    carbsG: null,
    fatG: null,
  });

  const partial: MealLogEntry[] = [
    {
      id: "5",
      description: "1 bowl of Mum's stew",
      kcal: 320,
      proteinG: null,
      carbsG: 28,
      fatG: null,
      createdAt: "2026-12-17T18:00:00.000Z",
    },
  ];
  assert.deepEqual(mealTotals(partial), {
    kcal: 320,
    proteinG: null,
    carbsG: 28,
    fatG: null,
  });
});

test("food search ranks exact and start matches first, then substring", () => {
  const rice = searchFoods("rice");
  assert.equal(rice[0]?.key, "rice");
  assert.ok(searchFoods("ban").some((food) => food.key === "banana"));
  assert.ok(searchFoods("oat").some((food) => food.key === "porridge"));
  assert.deepEqual(searchFoods("zzzz"), []);
  assert.deepEqual(searchFoods("   "), []);
  assert.ok(searchFoods("a").length <= 5);
  assert.ok(FOODS.length >= 20);
});

test("portion choices scale energy and macros from the food table", () => {
  const egg = findFood("egg");
  const rice = findFood("rice");
  assert.ok(egg && rice);
  assert.deepEqual(portionNutrition(egg, "two"), {
    description: "2 eggs",
    kcal: 140,
    proteinG: 12,
    carbsG: 1,
    fatG: 10,
  });
  assert.deepEqual(portionNutrition(rice, "half"), {
    description: "1/2 bowl of rice",
    kcal: 130,
    proteinG: 2.7,
    carbsG: 28,
    fatG: 0.3,
  });
  const grams = portionNutrition(rice, "grams", 100);
  assert.equal(grams?.description, "100 g of rice");
  assert.equal(grams?.kcal, 130);
  assert.equal(portionNutrition(rice, "grams", 0), null);
  assert.equal(portionNutrition(rice, "grams", null), null);
});

test("food search puts the owner's own foods first", () => {
  const custom: CustomFood = {
    id: "c1",
    name: "rice bowl",
    portionLabel: "1 bowl",
    portionGrams: 300,
    kcal: 400,
    proteinG: null,
    carbsG: 50,
    fatG: null,
  };
  const results = searchFoodCatalog("rice", [custom]);
  assert.equal(results[0]?.custom, true);
  assert.equal(results[0]?.food.name, "rice bowl");
  assert.ok(results.some((item) => !item.custom && item.food.key === "rice"));
});

test("custom food portions scale its values and keep unknown macros null", () => {
  const custom: CustomFood = {
    id: "c1",
    name: "Mum's stew",
    portionLabel: "1 bowl",
    portionGrams: 350,
    kcal: 320,
    proteinG: null,
    carbsG: 28,
    fatG: null,
  };
  const food = customFoodToFood(custom);
  assert.deepEqual(portionNutrition(food, "one"), {
    description: "1 bowl of Mum's stew",
    kcal: 320,
    proteinG: null,
    carbsG: 28,
    fatG: null,
  });
  assert.deepEqual(portionNutrition(food, "two"), {
    description: "2 bowls of Mum's stew",
    kcal: 640,
    proteinG: null,
    carbsG: 56,
    fatG: null,
  });
  assert.equal(portionNutrition(food, "grams", 175)?.kcal, 160);
  assert.equal(portionNutrition(food, "grams", 100)?.description, "100 g of Mum's stew");

  const noGrams = customFoodToFood({ ...custom, portionGrams: null });
  assert.equal(portionNutrition(noGrams, "grams", 100), null);
});

test("custom food input keeps blank macros blank and rejects bad values", () => {
  const clean = cleanCustomFoodInput({
    name: " Mum's stew ",
    portionLabel: " 1 bowl ",
    portionGrams: 350,
    kcal: 320,
    proteinG: null,
    carbsG: 28,
    fatG: null,
  });
  assert.equal(clean.ok, true);
  if (clean.ok) {
    assert.equal(clean.value.name, "Mum's stew");
    assert.equal(clean.value.portionLabel, "1 bowl");
    assert.equal(clean.value.portionGrams, 350);
    assert.equal(clean.value.kcal, 320);
    assert.equal(clean.value.proteinG, null);
    assert.equal(clean.value.carbsG, 28);
    assert.equal(clean.value.fatG, null);
  }
  assert.equal(cleanCustomFoodInput({ name: "", kcal: 100 }).ok, false);
  assert.equal(cleanCustomFoodInput({ name: "Soup", kcal: null }).ok, false);
  assert.equal(cleanCustomFoodInput({ name: "Soup", kcal: 100, proteinG: -1 }).ok, false);
  assert.equal(cleanCustomFoodInput({ name: "Soup", kcal: 100, portionGrams: 0 }).ok, false);
});

test("distance and pace show the owner's unit", () => {
  assert.equal(formatDistance(5, "km"), "5.0 km");
  assert.equal(formatDistance(1.609344, "mi"), "1.0 mi");
  assert.equal(formatPaceForUnit(336, "km"), "5:36 per km");
  assert.equal(formatPaceForUnit(336, "mi"), "9:01 per mi");
});

test("activity energy and pace use the fixed formulas and leave gaps null", () => {
  assert.equal(activityKcal("run", 28 * 60, 70), 343);
  assert.equal(activityKcal("walk", 30 * 60, null), null);
  assert.equal(activityKcal("other", 30 * 60, 70), null);
  assert.equal(activityPace(5, 28 * 60), 336);
  assert.equal(activityPace(0, 28 * 60), null);
  assert.equal(activityPace(5, null), null);
});

test("activity input cleaner keeps the form values and rejects bad ones", () => {
  assert.deepEqual(
    cleanActivityInput({ activity: " Run ", distanceKm: 5, durationS: 28 * 60, note: "  " }),
    {
      ok: true,
      activity: "run",
      distanceKm: 5,
      durationS: 1680,
      note: null,
    },
  );
  assert.deepEqual(
    cleanActivityInput({ activity: "walk", distanceKm: 3.456, durationS: 1200.4, note: " easy " }),
    {
      ok: true,
      activity: "walk",
      distanceKm: 3.46,
      durationS: 1200,
      note: "easy",
    },
  );
  assert.equal(cleanActivityInput({ activity: "run", distanceKm: 0, durationS: 60 }).ok, false);
  assert.equal(cleanActivityInput({ activity: "run", distanceKm: 5, durationS: 0 }).ok, false);
  assert.equal(cleanActivityInput({ activity: "run", distanceKm: null, durationS: null }).ok, false);
  assert.equal(cleanActivityInput({ activity: "dance", distanceKm: 5, durationS: null }).ok, false);
});

test("activity list groups all entries by day, newest first", () => {
  const now = new Date(2026, 11, 18, 12, 0, 0);
  const make = (id: string, date: Date): ActivityLogEntry => ({
    id,
    activity: "run",
    distanceKm: 5,
    durationS: 1680,
    paceSPerKm: 336,
    kcal: 343,
    note: null,
    createdAt: date.toISOString(),
  });
  const groups = groupActivitiesByDay(
    [
      make("past", new Date(2026, 11, 16, 9, 0)),
      make("today-early", new Date(2026, 11, 18, 7, 30)),
      make("yesterday", new Date(2026, 11, 17, 18, 0)),
      make("today-late", new Date(2026, 11, 18, 10, 0)),
      make("older", new Date(2026, 10, 30, 8, 0)),
    ],
    now,
  );
  assert.deepEqual(
    groups.map((group) => group.label),
    ["Today", "Yesterday", "Wed 16 Dec", "Mon 30 Nov"],
  );
  assert.deepEqual(
    groups[0]?.entries.map((entry) => entry.id),
    ["today-late", "today-early"],
  );
  assert.deepEqual(groups[1]?.entries.map((entry) => entry.id), ["yesterday"]);
  assert.deepEqual(groups[2]?.entries.map((entry) => entry.id), ["past"]);
  assert.deepEqual(groupActivitiesByDay([], now), []);
});
