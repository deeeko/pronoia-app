/*
 * The fixed food list for the quick log and meals: common foods with energy
 * and macronutrients for one default portion. Values are rounded reference
 * portions, kept in one table so the reader never guesses a number.
 */
export type FoodUnit = {
  one: string;
  many: string;
};

export type Food = {
  key: string;
  name: string;
  aliases: readonly string[];
  /** The default portion unit, for example egg, bowl or slice. */
  unit: FoodUnit;
  /** Grams in one default portion, used for a gram amount. */
  grams: number;
  kcal: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  /** Set when the food belongs to the owner's own list. */
  customId?: string;
  /** The owner's label for one default portion, for example "1 plate". */
  portionLabel?: string | null;
};

export type CustomFood = {
  id: string;
  name: string;
  portionLabel: string | null;
  portionGrams: number | null;
  kcal: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CustomFoodInput = {
  name: string;
  portionLabel?: string | null;
  portionGrams?: number | null;
  kcal: number | null;
  proteinG?: number | null;
  carbsG?: number | null;
  fatG?: number | null;
};

export type CleanCustomFoodInput = {
  name: string;
  portionLabel: string | null;
  portionGrams: number | null;
  kcal: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

export const FOODS: readonly Food[] = [
  {
    key: "egg",
    name: "egg",
    aliases: ["eggs", "egg"],
    unit: { one: "egg", many: "eggs" },
    grams: 50,
    kcal: 70,
    proteinG: 6,
    carbsG: 0.5,
    fatG: 5,
  },
  {
    key: "banana",
    name: "banana",
    aliases: ["bananas", "banana"],
    unit: { one: "banana", many: "bananas" },
    grams: 120,
    kcal: 105,
    proteinG: 1.3,
    carbsG: 27,
    fatG: 0.4,
  },
  {
    key: "apple",
    name: "apple",
    aliases: ["apples", "apple"],
    unit: { one: "apple", many: "apples" },
    grams: 180,
    kcal: 95,
    proteinG: 0.5,
    carbsG: 25,
    fatG: 0.3,
  },
  {
    key: "orange",
    name: "orange",
    aliases: ["oranges", "orange"],
    unit: { one: "orange", many: "oranges" },
    grams: 130,
    kcal: 62,
    proteinG: 1.2,
    carbsG: 15,
    fatG: 0.2,
  },
  {
    key: "rice",
    name: "rice",
    aliases: ["rice"],
    unit: { one: "bowl", many: "bowls" },
    grams: 200,
    kcal: 260,
    proteinG: 5.4,
    carbsG: 56,
    fatG: 0.6,
  },
  {
    key: "bread",
    name: "bread",
    aliases: ["bread", "toast"],
    unit: { one: "slice", many: "slices" },
    grams: 30,
    kcal: 80,
    proteinG: 3,
    carbsG: 15,
    fatG: 1,
  },
  {
    key: "chicken",
    name: "chicken",
    aliases: ["chicken"],
    unit: { one: "portion", many: "portions" },
    grams: 120,
    kcal: 200,
    proteinG: 37,
    carbsG: 0,
    fatG: 4.5,
  },
  {
    key: "fish",
    name: "fish",
    aliases: ["fish"],
    unit: { one: "portion", many: "portions" },
    grams: 120,
    kcal: 200,
    proteinG: 30,
    carbsG: 0,
    fatG: 8,
  },
  {
    key: "porridge",
    name: "porridge",
    aliases: ["porridge", "oats", "oatmeal"],
    unit: { one: "bowl", many: "bowls" },
    grams: 250,
    kcal: 150,
    proteinG: 5,
    carbsG: 27,
    fatG: 3,
  },
  {
    key: "pasta",
    name: "pasta",
    aliases: ["pasta", "spaghetti"],
    unit: { one: "bowl", many: "bowls" },
    grams: 250,
    kcal: 320,
    proteinG: 12,
    carbsG: 62,
    fatG: 3,
  },
  {
    key: "potato",
    name: "potato",
    aliases: ["potatoes", "potato"],
    unit: { one: "potato", many: "potatoes" },
    grams: 180,
    kcal: 160,
    proteinG: 4,
    carbsG: 37,
    fatG: 0.2,
  },
  {
    key: "tomato",
    name: "tomato",
    aliases: ["tomatoes", "tomato"],
    unit: { one: "tomato", many: "tomatoes" },
    grams: 120,
    kcal: 22,
    proteinG: 1,
    carbsG: 4.8,
    fatG: 0.2,
  },
  {
    key: "cheese",
    name: "cheese",
    aliases: ["cheese"],
    unit: { one: "slice", many: "slices" },
    grams: 30,
    kcal: 110,
    proteinG: 7,
    carbsG: 0.4,
    fatG: 9,
  },
  {
    key: "yoghurt",
    name: "yoghurt",
    aliases: ["yoghurt", "yogurt"],
    unit: { one: "pot", many: "pots" },
    grams: 150,
    kcal: 100,
    proteinG: 5,
    carbsG: 12,
    fatG: 3,
  },
  {
    key: "milk",
    name: "milk",
    aliases: ["milk"],
    unit: { one: "glass", many: "glasses" },
    grams: 250,
    kcal: 120,
    proteinG: 8,
    carbsG: 12,
    fatG: 4.5,
  },
  {
    key: "beans",
    name: "beans",
    aliases: ["beans"],
    unit: { one: "bowl", many: "bowls" },
    grams: 200,
    kcal: 220,
    proteinG: 15,
    carbsG: 40,
    fatG: 0.8,
  },
  {
    key: "salad",
    name: "salad",
    aliases: ["salad"],
    unit: { one: "bowl", many: "bowls" },
    grams: 200,
    kcal: 80,
    proteinG: 3,
    carbsG: 8,
    fatG: 4,
  },
  {
    key: "avocado",
    name: "avocado",
    aliases: ["avocado", "avocados"],
    unit: { one: "avocado", many: "avocados" },
    grams: 150,
    kcal: 240,
    proteinG: 3,
    carbsG: 12,
    fatG: 22,
  },
  {
    key: "sandwich",
    name: "sandwich",
    aliases: ["sandwiches", "sandwich"],
    unit: { one: "sandwich", many: "sandwiches" },
    grams: 150,
    kcal: 300,
    proteinG: 12,
    carbsG: 35,
    fatG: 12,
  },
  {
    key: "coffee",
    name: "coffee",
    aliases: ["coffee"],
    unit: { one: "cup", many: "cups" },
    grams: 250,
    kcal: 2,
    proteinG: 0.3,
    carbsG: 0,
    fatG: 0,
  },
  {
    key: "tea",
    name: "tea",
    aliases: ["tea"],
    unit: { one: "cup", many: "cups" },
    grams: 250,
    kcal: 1,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
  },
];

export const FOOD_BY_KEY: ReadonlyMap<string, Food> = new Map(FOODS.map((food) => [food.key, food]));

export function findFood(name: string): Food | null {
  const lower = name.trim().toLowerCase();
  return FOODS.find((food) => food.key === lower || food.name === lower || food.aliases.includes(lower)) ?? null;
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function formatMultiplier(value: number): string {
  if (Math.abs(value - 0.5) < 1e-9) return "1/2";
  if (Math.abs(value - 0.25) < 1e-9) return "1/4";
  if (Math.abs(value - 0.75) < 1e-9) return "3/4";
  return String(roundTo(value, 2));
}

function pluralizeUnit(unit: string): string {
  const word = unit.trim();
  if (!word) return "portions";
  if (/(?:s|x|z|ch|sh)$/i.test(word)) return `${word}es`;
  if (/[^aeiou]y$/i.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

function parsePortionLabel(label: string): { count: number | null; unit: string } {
  const match = /^(\d+(?:\.\d+)?|a|an|one)\s+(.+)$/i.exec(label);
  if (!match) return { count: null, unit: label };
  const rawCount = match[1].toLowerCase();
  const count = rawCount === "a" || rawCount === "an" || rawCount === "one" ? 1 : Number(rawCount);
  return { count: Number.isFinite(count) ? count : null, unit: match[2].trim() };
}

export function customPortionUnitLabel(food: Food, multiplier: number): string {
  const label = (food.portionLabel ?? "").trim();
  if (!label) {
    return `${formatMultiplier(multiplier)} ${multiplier > 1 ? "portions" : "portion"}`;
  }

  const parsed = parsePortionLabel(label);
  if (parsed.count !== null) {
    const scaled = parsed.count * multiplier;
    const unit = scaled > 1 ? pluralizeUnit(parsed.unit) : parsed.unit;
    return `${formatMultiplier(scaled)} ${unit}`;
  }

  const unit = multiplier > 1 ? pluralizeUnit(parsed.unit) : parsed.unit;
  return `${formatMultiplier(multiplier)} ${unit}`;
}

export function customFoodToFood(custom: CustomFood): Food {
  const name = custom.name.trim();
  return {
    key: `custom:${custom.id}`,
    name,
    aliases: [name],
    unit: { one: "portion", many: "portions" },
    grams: custom.portionGrams ?? 0,
    kcal: custom.kcal,
    proteinG: custom.proteinG,
    carbsG: custom.carbsG,
    fatG: custom.fatG,
    customId: custom.id,
    portionLabel: custom.portionLabel,
  };
}

function cleanOptionalNumber(
  value: unknown,
  error: string,
  positiveOnly = false,
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === null || value === undefined || value === "") {
    return { ok: true, value: null };
  }
  if (typeof value !== "number" && typeof value !== "string") {
    return { ok: false, error };
  }
  if (typeof value === "string" && value.trim() === "") {
    return { ok: true, value: null };
  }
  const number = typeof value === "number" ? value : Number(value.trim());
  if (!Number.isFinite(number) || (positiveOnly ? number <= 0 : number < 0)) {
    return { ok: false, error };
  }
  return { ok: true, value: number };
}

export function cleanCustomFoodInput(
  input: CustomFoodInput,
): { ok: true; value: CleanCustomFoodInput } | { ok: false; error: string } {
  const raw = (input ?? {}) as Partial<CustomFoodInput>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return { ok: false, error: "Enter a name for your food." };
  if (name.length > 80) return { ok: false, error: "Keep the name to 80 characters or fewer." };

  const portionLabel =
    typeof raw.portionLabel === "string" && raw.portionLabel.trim()
      ? raw.portionLabel.trim()
      : null;
  if (portionLabel && portionLabel.length > 80) {
    return { ok: false, error: "Keep the portion label to 80 characters or fewer." };
  }

  const kcal = cleanOptionalNumber(raw.kcal, "Enter the calories for one portion.");
  if (!kcal.ok) return kcal;
  if (kcal.value === null) return { ok: false, error: "Enter the calories for one portion." };

  const portionGrams = cleanOptionalNumber(
    raw.portionGrams,
    "Enter grams above 0, or leave it blank.",
    true,
  );
  if (!portionGrams.ok) return portionGrams;

  const proteinG = cleanOptionalNumber(
    raw.proteinG,
    "Enter protein as 0 or more, or leave it blank.",
  );
  if (!proteinG.ok) return proteinG;

  const carbsG = cleanOptionalNumber(
    raw.carbsG,
    "Enter carbs as 0 or more, or leave it blank.",
  );
  if (!carbsG.ok) return carbsG;

  const fatG = cleanOptionalNumber(raw.fatG, "Enter fat as 0 or more, or leave it blank.");
  if (!fatG.ok) return fatG;

  return {
    ok: true,
    value: {
      name,
      portionLabel,
      portionGrams: portionGrams.value === null ? null : roundTo(portionGrams.value, 1),
      kcal: Math.round(kcal.value),
      proteinG: proteinG.value === null ? null : roundTo(proteinG.value, 1),
      carbsG: carbsG.value === null ? null : roundTo(carbsG.value, 1),
      fatG: fatG.value === null ? null : roundTo(fatG.value, 1),
    },
  };
}
