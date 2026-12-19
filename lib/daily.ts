import { formatPace } from "../engine/quick-log";
import { weekMinutes, weekSummaryFromLogs, type WeekActivityLog } from "./home";
import {
  FOODS,
  customFoodToFood,
  customPortionUnitLabel,
  type CustomFood,
  type Food,
} from "./meals";

/*
 * Daily helpers shared by the Activity and Meals screens, the previews and the
 * tests. Pure functions: search, portions, totals and week minutes never touch
 * the network.
 */
export type DistanceUnit = "km" | "mi";

export type ActivityLogEntry = {
  id: string;
  activity: string;
  distanceKm: number | null;
  durationS: number | null;
  paceSPerKm: number | null;
  kcal: number | null;
  note: string | null;
  createdAt: string;
};

export type MealLogEntry = {
  id: string;
  description: string;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  createdAt: string;
};

export type MealTotals = {
  kcal: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

export type PortionKind = "half" | "one" | "two" | "grams";

export type MealDraft = {
  description: string;
  kcal: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function trimNumber(value: number): string {
  const text = String(roundTo(value, 1));
  return text.replace(/\.0$/, "");
}

function numberOrZero(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function knownNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

/* Active minutes for Monday to Sunday from activity_log rows. */
export function weekActivityMinutes(
  activities: readonly WeekActivityLog[],
  now: Date,
): number {
  return weekMinutes(weekSummaryFromLogs(activities, [], now));
}

export const ACTIVITY_CHOICES = ["run", "walk", "cycle", "swim", "other"] as const;

export type ActivityInput = {
  activity: string;
  distanceKm: number | null;
  durationS: number | null;
  note?: string | null;
};

export function cleanActivityInput(input: ActivityInput):
  | {
      ok: true;
      activity: string;
      distanceKm: number | null;
      durationS: number | null;
      note: string | null;
    }
  | { ok: false; error: string } {
  const activity = typeof input.activity === "string" ? input.activity.trim().toLowerCase() : "";
  if (!(ACTIVITY_CHOICES as readonly string[]).includes(activity)) {
    return { ok: false, error: "Choose an activity." };
  }

  const distanceKm =
    input.distanceKm === null || input.distanceKm === undefined
      ? null
      : Number(input.distanceKm);
  if (distanceKm !== null && (!Number.isFinite(distanceKm) || distanceKm <= 0)) {
    return { ok: false, error: "Enter a distance above 0." };
  }

  const durationS =
    input.durationS === null || input.durationS === undefined ? null : Number(input.durationS);
  if (durationS !== null && (!Number.isFinite(durationS) || durationS <= 0)) {
    return { ok: false, error: "Enter a time above 0." };
  }

  if (distanceKm === null && durationS === null) {
    return { ok: false, error: "Add a distance or a time." };
  }

  const note = typeof input.note === "string" && input.note.trim() ? input.note.trim() : null;
  return {
    ok: true,
    activity,
    distanceKm: distanceKm === null ? null : Math.round(distanceKm * 100) / 100,
    durationS: durationS === null ? null : Math.round(durationS),
    note,
  };
}

export type ActivityDayGroup = {
  key: string;
  label: string;
  entries: ActivityLogEntry[];
};

function dayKey(date: Date, timeZone?: string): string {
  if (timeZone) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/* Newest first, grouped by day: Today, Yesterday, then dates. */
export function groupActivitiesByDay(
  activities: readonly ActivityLogEntry[],
  now = new Date(),
  timeZone?: string,
): ActivityDayGroup[] {
  const todayKey = dayKey(now, timeZone);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayKey = dayKey(yesterday, timeZone);

  const sorted = [...activities].sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
  });

  const groups = new Map<string, ActivityDayGroup>();
  for (const entry of sorted) {
    const date = new Date(entry.createdAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = dayKey(date, timeZone);
    const label =
      key === todayKey
        ? "Today"
        : key === yesterdayKey
          ? "Yesterday"
          : formatLogDate(entry.createdAt, timeZone);
    const existing = groups.get(key);
    if (existing) {
      existing.entries.push(entry);
    } else {
      groups.set(key, { key, label, entries: [entry] });
    }
  }
  return [...groups.values()];
}

/* Energy and macronutrient totals: add known values and leave the rest null. */
export function mealTotals(meals: readonly MealLogEntry[]): MealTotals {
  if (meals.length === 0) {
    return { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };
  }

  let kcal = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let hasProtein = false;
  let hasCarbs = false;
  let hasFat = false;

  for (const meal of meals) {
    kcal += numberOrZero(meal.kcal);

    const protein = knownNumber(meal.proteinG);
    if (protein !== null) {
      proteinG += protein;
      hasProtein = true;
    }

    const carbs = knownNumber(meal.carbsG);
    if (carbs !== null) {
      carbsG += carbs;
      hasCarbs = true;
    }

    const fat = knownNumber(meal.fatG);
    if (fat !== null) {
      fatG += fat;
      hasFat = true;
    }
  }

  return {
    kcal: Math.round(kcal),
    proteinG: hasProtein ? roundTo(proteinG, 1) : null,
    carbsG: hasCarbs ? roundTo(carbsG, 1) : null,
    fatG: hasFat ? roundTo(fatG, 1) : null,
  };
}

function foodScore(food: Food, query: string): number {
  const names = [food.name, food.key, ...food.aliases].map((name) => name.toLowerCase());
  if (names.some((name) => name === query)) return 0;
  if (names.some((name) => name.startsWith(query))) return 1;
  if (names.some((name) => name.split(/\s+/).some((word) => word.startsWith(query)))) return 2;
  if (names.some((name) => name.includes(query))) return 3;
  return Number.POSITIVE_INFINITY;
}

/* Best few food matches: exact, then start, then word start, then substring. */
export function searchFoods(query: string, foods: readonly Food[] = FOODS, limit = 5): Food[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return foods
    .map((food) => ({ food, score: foodScore(food, q) }))
    .filter((item) => Number.isFinite(item.score))
    .sort(
      (a, b) =>
        a.score - b.score ||
        a.food.name.length - b.food.name.length ||
        a.food.name.localeCompare(b.food.name),
    )
    .slice(0, limit)
    .map((item) => item.food);
}

export type FoodSearchItem = {
  food: Food;
  custom: boolean;
};

/* Search the owner's own foods first, then the built-in list. */
export function searchFoodCatalog(
  query: string,
  customFoods: readonly CustomFood[] = [],
  limit = 5,
): FoodSearchItem[] {
  const own = searchFoods(query, customFoods.map(customFoodToFood), limit);
  const builtIn = searchFoods(query, FOODS, limit);
  return [
    ...own.map((food) => ({ food, custom: true })),
    ...builtIn.map((food) => ({ food, custom: false })),
  ].slice(0, limit);
}

/* One portion of a food from the fixed table or the owner's own list. */
export function portionNutrition(
  food: Food,
  kind: PortionKind,
  grams?: number | null,
): MealDraft | null {
  let multiplier: number;
  let description: string;

  if (kind === "grams") {
    const amount = grams === null || grams === undefined ? Number.NaN : Number(grams);
    if (!Number.isFinite(amount) || amount <= 0 || !(food.grams > 0)) return null;
    multiplier = amount / food.grams;
    description = `${trimNumber(amount)} g of ${food.name}`;
  } else {
    multiplier = kind === "half" ? 0.5 : kind === "one" ? 1 : 2;
    if (food.customId) {
      description = `${customPortionUnitLabel(food, multiplier)} of ${food.name}`;
    } else {
      const count = kind === "half" ? "1/2" : kind === "one" ? "1" : "2";
      const unitWord = kind === "two" ? food.unit.many : food.unit.one;
      description =
        food.unit.one === food.name
          ? `${count} ${unitWord}`
          : `${count} ${unitWord} of ${food.name}`;
    }
  }

  const scale = (value: number | null): number | null =>
    value === null ? null : roundTo(value * multiplier, 1);

  return {
    description,
    kcal: Math.round(food.kcal * multiplier),
    proteinG: scale(food.proteinG),
    carbsG: scale(food.carbsG),
    fatG: scale(food.fatG),
  };
}

export function formatDistance(distanceKm: number, unit: DistanceUnit): string {
  const value = unit === "mi" ? distanceKm / 1.609344 : distanceKm;
  return `${value.toFixed(1)} ${unit}`;
}

export function formatPaceForUnit(paceSPerKm: number, unit: DistanceUnit): string {
  const seconds = unit === "mi" ? paceSPerKm * 1.609344 : paceSPerKm;
  return `${formatPace(Math.round(seconds))} per ${unit}`;
}

export function formatLogDate(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(timeZone ? { timeZone } : {}),
  });
}
