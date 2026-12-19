"use server";

import { revalidatePath } from "next/cache";
import {
  activityKcal,
  activityPace,
  type QuickLogActivity,
  type QuickLogEntry,
  type QuickLogMeal,
} from "@/engine/quick-log";
import {
  cleanActivityInput,
  portionNutrition,
  type ActivityInput,
  type ActivityLogEntry,
  type MealLogEntry,
  type PortionKind,
} from "@/lib/daily";
import {
  cleanCustomFoodInput,
  customFoodToFood,
  findFood,
  type CustomFood,
  type CustomFoodInput,
  type Food,
} from "@/lib/meals";
import { createClient } from "@/lib/supabase/server";

export type SaveQuickLogInput = {
  entries: QuickLogEntry[];
  sourceText: string;
  replaceIds?: string[];
};

export type SaveQuickLogResult = { ok: true; ids: string[] } | { ok: false; error: string };

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to save your log.";
const SAVE_ERROR = "Your log wasn't saved. Check your connection and try again.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_QUICK_ENTRIES = 50;
const MAX_SOURCE_TEXT = 2000;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function isFiniteOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isValidQuickEntry(entry: unknown): entry is QuickLogEntry {
  if (!entry || typeof entry !== "object") return false;
  const row = entry as Record<string, unknown>;
  if (typeof row.sourceText !== "string" || row.sourceText.length > MAX_SOURCE_TEXT) return false;
  if (row.kind === "activity") {
    return (
      typeof row.activity === "string" &&
      row.activity.trim().length > 0 &&
      row.activity.length <= 40 &&
      isFiniteOrNull(row.distanceKm) &&
      isFiniteOrNull(row.durationS) &&
      isFiniteOrNull(row.paceSPerKm) &&
      isFiniteOrNull(row.kcal)
    );
  }
  if (row.kind === "meal") {
    return (
      typeof row.description === "string" &&
      row.description.trim().length > 0 &&
      row.description.length <= 300 &&
      isFiniteOrNull(row.kcal) &&
      isFiniteOrNull(row.proteinG) &&
      isFiniteOrNull(row.carbsG) &&
      isFiniteOrNull(row.fatG)
    );
  }
  return false;
}

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("person_id").maybeSingle();
  if (!profile?.person_id) return null;
  return { supabase, personId: profile.person_id as string };
}

export async function saveQuickLog(input: SaveQuickLogInput): Promise<SaveQuickLogResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  if (!input || typeof input !== "object") return { ok: false, error: SAVE_ERROR };

  const entries = Array.isArray(input.entries) ? input.entries : [];
  if (entries.length > MAX_QUICK_ENTRIES || entries.some((entry) => !isValidQuickEntry(entry))) {
    return { ok: false, error: SAVE_ERROR };
  }
  const sourceText =
    typeof input.sourceText === "string" ? input.sourceText.slice(0, MAX_SOURCE_TEXT) : "";
  const replaceIds = Array.isArray(input.replaceIds) ? input.replaceIds : [];
  if (replaceIds.length > MAX_QUICK_ENTRIES || replaceIds.some((id) => !isUuid(id))) {
    return { ok: false, error: SAVE_ERROR };
  }

  const activities = entries.filter(
    (entry): entry is QuickLogActivity => entry.kind === "activity",
  );
  const meals = entries.filter((entry): entry is QuickLogMeal => entry.kind === "meal");

  if (replaceIds.length > 0) {
    const [activityDelete, mealDelete] = await Promise.all([
      me.supabase.from("activity_log").delete().in("id", replaceIds),
      me.supabase.from("meal_log").delete().in("id", replaceIds),
    ]);
    if (activityDelete.error || mealDelete.error) {
      return { ok: false, error: SAVE_ERROR };
    }
  }

  if (activities.length === 0 && meals.length === 0) {
    return { ok: true, ids: [] };
  }

  const insertedIds: string[] = [];

  if (activities.length > 0) {
    const { data, error } = await me.supabase
      .from("activity_log")
      .insert(
        activities.map((entry) => ({
          owner_id: me.personId,
          activity: entry.activity,
          distance_km: entry.distanceKm,
          duration_s: entry.durationS,
          pace_s_per_km: entry.paceSPerKm,
          kcal: entry.kcal,
          source_text: sourceText,
        })),
      )
      .select("id");
    if (error || !data) return { ok: false, error: SAVE_ERROR };
    insertedIds.push(...data.map((row) => row.id as string));
  }

  if (meals.length > 0) {
    const { data, error } = await me.supabase
      .from("meal_log")
      .insert(
        meals.map((entry) => ({
          owner_id: me.personId,
          description: entry.description,
          kcal: entry.kcal,
          protein_g: entry.proteinG,
          carbs_g: entry.carbsG,
          fat_g: entry.fatG,
          source_text: sourceText,
        })),
      )
      .select("id");
    if (error || !data) {
      if (insertedIds.length > 0) {
        await me.supabase.from("activity_log").delete().in("id", insertedIds);
      }
      return { ok: false, error: SAVE_ERROR };
    }
    insertedIds.push(...data.map((row) => row.id as string));
  }

  revalidatePath("/app");
  revalidatePath("/app/daily");
  revalidatePath("/app/timeline");
  return { ok: true, ids: insertedIds };
}

/* ---------- Activity and meals screens (5.2, 5.3) ---------- */

export type ActivityResult =
  | { ok: true; entry: ActivityLogEntry }
  | { ok: false; error: string };

export type MealInput = {
  foodKey?: string;
  customFoodId?: string;
  portion: PortionKind;
  grams?: number | null;
};

export type MealResult = { ok: true; entry: MealLogEntry } | { ok: false; error: string };

export type CustomFoodResult =
  | { ok: true; food: CustomFood }
  | { ok: false; error: string };

export type DeleteResult = { ok: true } | { ok: false; error: string };

const ACTIVITY_SAVE_ERROR = "That activity wasn't saved. Check your connection and try again.";
const ACTIVITY_UPDATE_ERROR = "That activity wasn't changed. Check your connection and try again.";
const ACTIVITY_DELETE_ERROR = "That activity wasn't deleted. Check your connection and try again.";
const MEAL_SAVE_ERROR = "That meal wasn't saved. Check your connection and try again.";
const MEAL_DELETE_ERROR = "That meal wasn't deleted. Check your connection and try again.";
const FOOD_NOT_FOUND_ERROR = "That food is not in the list yet.";
const CUSTOM_FOOD_NOT_FOUND_ERROR = "That food is not in your list.";
const CUSTOM_FOOD_SAVE_ERROR = "That food wasn't saved. Check your connection and try again.";
const CUSTOM_FOOD_UPDATE_ERROR = "That food wasn't changed. Check your connection and try again.";
const CUSTOM_FOOD_DELETE_ERROR = "That food wasn't deleted. Check your connection and try again.";

const ACTIVITY_COLUMNS =
  "id, activity, distance_km, duration_s, pace_s_per_km, kcal, source_text, created_at";
const MEAL_COLUMNS = "id, description, kcal, protein_g, carbs_g, fat_g, created_at";
const CUSTOM_FOOD_COLUMNS =
  "id, name, portion_label, portion_grams, kcal, protein_g, carbs_g, fat_g, created_at, updated_at";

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

function numberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function integerOrNull(value: number | string | null | undefined): number | null {
  const number = numberOrNull(value);
  return number === null ? null : Math.round(number);
}

function activityFromRow(row: ActivityRow): ActivityLogEntry {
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

function mealFromRow(row: MealRow): MealLogEntry {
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

function customFoodFromRow(row: CustomFoodRow): CustomFood {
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

async function ownerWeightKg(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<number | null> {
  const { data } = await supabase.from("body_metrics").select("weight_kg").maybeSingle();
  const value = data?.weight_kg;
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export async function addActivityEntry(input: ActivityInput): Promise<ActivityResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const clean = cleanActivityInput(input);
  if (!clean.ok) return clean;

  const weightKg = await ownerWeightKg(me.supabase);
  const paceSPerKm = activityPace(clean.distanceKm, clean.durationS);
  const kcal = activityKcal(clean.activity, clean.durationS, weightKg);

  const { data, error } = await me.supabase
    .from("activity_log")
    .insert({
      owner_id: me.personId,
      activity: clean.activity,
      distance_km: clean.distanceKm,
      duration_s: clean.durationS,
      pace_s_per_km: paceSPerKm,
      kcal,
      source_text: clean.note,
    })
    .select(ACTIVITY_COLUMNS)
    .single();
  if (error || !data) return { ok: false, error: ACTIVITY_SAVE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  revalidatePath("/app/timeline");
  return { ok: true, entry: activityFromRow(data as ActivityRow) };
}

export async function updateActivityEntry(
  id: string,
  input: ActivityInput,
): Promise<ActivityResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  if (!isUuid(id)) {
    return { ok: false, error: ACTIVITY_UPDATE_ERROR };
  }

  const clean = cleanActivityInput(input);
  if (!clean.ok) return clean;

  const weightKg = await ownerWeightKg(me.supabase);
  const paceSPerKm = activityPace(clean.distanceKm, clean.durationS);
  const kcal = activityKcal(clean.activity, clean.durationS, weightKg);

  const { data, error } = await me.supabase
    .from("activity_log")
    .update({
      activity: clean.activity,
      distance_km: clean.distanceKm,
      duration_s: clean.durationS,
      pace_s_per_km: paceSPerKm,
      kcal,
      source_text: clean.note,
    })
    .eq("id", id)
    .select(ACTIVITY_COLUMNS)
    .maybeSingle();
  if (error || !data) return { ok: false, error: ACTIVITY_UPDATE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  return { ok: true, entry: activityFromRow(data as ActivityRow) };
}

export async function deleteActivityEntry(id: string): Promise<DeleteResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  if (!isUuid(id)) {
    return { ok: false, error: ACTIVITY_DELETE_ERROR };
  }
  const { data, error } = await me.supabase
    .from("activity_log")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: ACTIVITY_DELETE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  return { ok: true };
}

export async function addCustomFood(input: CustomFoodInput): Promise<CustomFoodResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const clean = cleanCustomFoodInput(input);
  if (!clean.ok) return clean;

  const { data, error } = await me.supabase
    .from("custom_foods")
    .insert({
      owner_id: me.personId,
      name: clean.value.name,
      portion_label: clean.value.portionLabel,
      portion_grams: clean.value.portionGrams,
      kcal: clean.value.kcal,
      protein_g: clean.value.proteinG,
      carbs_g: clean.value.carbsG,
      fat_g: clean.value.fatG,
    })
    .select(CUSTOM_FOOD_COLUMNS)
    .single();
  if (error || !data) return { ok: false, error: CUSTOM_FOOD_SAVE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  return { ok: true, food: customFoodFromRow(data as CustomFoodRow) };
}

export async function updateCustomFood(
  id: string,
  input: CustomFoodInput,
): Promise<CustomFoodResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  if (!isUuid(id)) {
    return { ok: false, error: CUSTOM_FOOD_UPDATE_ERROR };
  }

  const clean = cleanCustomFoodInput(input);
  if (!clean.ok) return clean;

  const { data, error } = await me.supabase
    .from("custom_foods")
    .update({
      name: clean.value.name,
      portion_label: clean.value.portionLabel,
      portion_grams: clean.value.portionGrams,
      kcal: clean.value.kcal,
      protein_g: clean.value.proteinG,
      carbs_g: clean.value.carbsG,
      fat_g: clean.value.fatG,
    })
    .eq("id", id)
    .select(CUSTOM_FOOD_COLUMNS)
    .maybeSingle();
  if (error || !data) return { ok: false, error: CUSTOM_FOOD_UPDATE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  return { ok: true, food: customFoodFromRow(data as CustomFoodRow) };
}

export async function deleteCustomFood(id: string): Promise<DeleteResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  if (!isUuid(id)) {
    return { ok: false, error: CUSTOM_FOOD_DELETE_ERROR };
  }

  const { data, error } = await me.supabase
    .from("custom_foods")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: CUSTOM_FOOD_DELETE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  return { ok: true };
}

export async function addMealEntry(input: MealInput): Promise<MealResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const raw = (input ?? {}) as Partial<MealInput>;
  const portion = raw.portion;
  if (portion !== "half" && portion !== "one" && portion !== "two" && portion !== "grams") {
    return { ok: false, error: "Choose a portion." };
  }

  let food: Food | null = null;
  if (typeof raw.customFoodId === "string" && raw.customFoodId.length > 0) {
    if (!isUuid(raw.customFoodId)) {
      return { ok: false, error: CUSTOM_FOOD_NOT_FOUND_ERROR };
    }
    const { data, error } = await me.supabase
      .from("custom_foods")
      .select(CUSTOM_FOOD_COLUMNS)
      .eq("id", raw.customFoodId)
      .maybeSingle();
    if (error) return { ok: false, error: MEAL_SAVE_ERROR };
    if (!data) return { ok: false, error: CUSTOM_FOOD_NOT_FOUND_ERROR };
    food = customFoodToFood(customFoodFromRow(data as CustomFoodRow));
  } else {
    food = findFood(typeof raw.foodKey === "string" ? raw.foodKey : "");
    if (!food) return { ok: false, error: FOOD_NOT_FOUND_ERROR };
  }

  const draft = portionNutrition(food, portion, raw.grams);
  if (!draft) return { ok: false, error: "Enter an amount above 0." };

  const { data, error } = await me.supabase
    .from("meal_log")
    .insert({
      owner_id: me.personId,
      description: draft.description,
      kcal: draft.kcal,
      protein_g: draft.proteinG,
      carbs_g: draft.carbsG,
      fat_g: draft.fatG,
      source_text: null,
    })
    .select(MEAL_COLUMNS)
    .single();
  if (error || !data) return { ok: false, error: MEAL_SAVE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  revalidatePath("/app/timeline");
  return { ok: true, entry: mealFromRow(data as MealRow) };
}

export async function deleteMealEntry(id: string): Promise<DeleteResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  if (!isUuid(id)) {
    return { ok: false, error: MEAL_DELETE_ERROR };
  }
  const { data, error } = await me.supabase
    .from("meal_log")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: MEAL_DELETE_ERROR };

  revalidatePath("/app");
  revalidatePath("/app/daily");
  return { ok: true };
}
