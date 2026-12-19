import {
  type ActivityLogEntry,
  type DistanceUnit,
  type MealLogEntry,
} from "@/lib/daily";
import { startOfWeekMonday, weekSummaryFromLogs, type WeekSummary } from "@/lib/home";
import type { CustomFood } from "@/lib/meals";
import { packByCode } from "@/lib/regions";
import { createClient } from "@/lib/supabase/server";

/*
 * Reads for the owner's own daily logs. Row-level security limits every query
 * to the signed-in person's rows, so no owner filter is needed here.
 */
export async function getMyWeekSummary(now = new Date()): Promise<WeekSummary> {
  const supabase = await createClient();
  const startIso = startOfWeekMonday(now).toISOString();

  const [{ data: activities }, { data: meals }] = await Promise.all([
    supabase
      .from("activity_log")
      .select("created_at, duration_s")
      .gte("created_at", startIso),
    supabase.from("meal_log").select("created_at").gte("created_at", startIso),
  ]);

  return weekSummaryFromLogs(activities ?? [], meals ?? [], now);
}

export async function getMyWeightKg(): Promise<number | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("body_metrics").select("weight_kg").maybeSingle();
  const value = data?.weight_kg;
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export async function getMyDistanceUnit(): Promise<DistanceUnit> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("home_country").maybeSingle();
  const pack = packByCode(data?.home_country ?? "");
  return pack.units === "us" ? "mi" : "km";
}

export async function getMyLanguage(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("language").maybeSingle();
  const language = typeof data?.language === "string" ? data.language.trim() : "";
  return language || "en";
}

function numberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function integerOrNull(value: number | string | null | undefined): number | null {
  const number = numberOrNull(value);
  return number === null ? null : Math.round(number);
}

type ActivityRow = {
  id: string;
  activity: string;
  distance_km: number | string | null;
  duration_s: number | string | null;
  pace_s_per_km: number | string | null;
  kcal: number | string | null;
  source_text: string | null;
  created_at: string;
};

type MealRow = {
  id: string;
  description: string;
  kcal: number | string | null;
  protein_g: number | string | null;
  carbs_g: number | string | null;
  fat_g: number | string | null;
  created_at: string;
};

type CustomFoodRow = {
  id: string;
  name: string;
  portion_label: string | null;
  portion_grams: number | string | null;
  kcal: number | string | null;
  protein_g: number | string | null;
  carbs_g: number | string | null;
  fat_g: number | string | null;
  created_at: string;
  updated_at: string;
};

export function mapActivityRow(row: ActivityRow): ActivityLogEntry {
  return {
    id: row.id,
    activity: row.activity,
    distanceKm: numberOrNull(row.distance_km),
    durationS: integerOrNull(row.duration_s),
    paceSPerKm: integerOrNull(row.pace_s_per_km),
    kcal: integerOrNull(row.kcal),
    note: row.source_text?.trim() ? row.source_text.trim() : null,
    createdAt: row.created_at,
  };
}

export function mapMealRow(row: MealRow): MealLogEntry {
  return {
    id: row.id,
    description: row.description,
    kcal: integerOrNull(row.kcal),
    proteinG: numberOrNull(row.protein_g),
    carbsG: numberOrNull(row.carbs_g),
    fatG: numberOrNull(row.fat_g),
    createdAt: row.created_at,
  };
}

export function mapCustomFoodRow(row: CustomFoodRow): CustomFood {
  return {
    id: row.id,
    name: row.name,
    portionLabel: row.portion_label?.trim() ? row.portion_label.trim() : null,
    portionGrams: numberOrNull(row.portion_grams),
    kcal: integerOrNull(row.kcal) ?? 0,
    proteinG: numberOrNull(row.protein_g),
    carbsG: numberOrNull(row.carbs_g),
    fatG: numberOrNull(row.fat_g),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getMyActivities(): Promise<ActivityLogEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activity_log")
    .select("id, activity, distance_km, duration_s, pace_s_per_km, kcal, source_text, created_at")
    .order("created_at", { ascending: false });
  return ((data as ActivityRow[] | null) ?? []).map(mapActivityRow);
}

export async function getMyActivitiesThisWeek(now = new Date()): Promise<ActivityLogEntry[]> {
  const supabase = await createClient();
  const start = startOfWeekMonday(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  const { data } = await supabase
    .from("activity_log")
    .select("id, activity, distance_km, duration_s, pace_s_per_km, kcal, source_text, created_at")
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString())
    .order("created_at", { ascending: false });

  return ((data as ActivityRow[] | null) ?? []).map(mapActivityRow);
}

export async function getMyMealsToday(now = new Date()): Promise<MealLogEntry[]> {
  const supabase = await createClient();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const { data } = await supabase
    .from("meal_log")
    .select("id, description, kcal, protein_g, carbs_g, fat_g, created_at")
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString())
    .order("created_at", { ascending: false });

  return ((data as MealRow[] | null) ?? []).map(mapMealRow);
}

export async function getMyCustomFoods(): Promise<CustomFood[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("custom_foods")
    .select(
      "id, name, portion_label, portion_grams, kcal, protein_g, carbs_g, fat_g, created_at, updated_at",
    )
    .order("created_at", { ascending: false });

  return ((data as CustomFoodRow[] | null) ?? []).map(mapCustomFoodRow);
}
