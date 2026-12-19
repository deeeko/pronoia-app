import {
  FOODS,
  customFoodToFood,
  customPortionUnitLabel,
  type CustomFood,
  type Food,
} from "../lib/meals";

/*
 * The fixed quick-log reader (PRODUCT.md section 7, feature 20; UI-BRIEF 5.1).
 * One sentence in, entries out plus the parts it could not read. Pure and
 * deterministic: no network, no AI. Anything not matched by a fixed pattern is
 * returned in `unread` with its exact text, never guessed.
 */

export type QuickLogActivity = {
  kind: "activity";
  /** Stored activity key, for example run, walk or cycle. */
  activity: string;
  /** Screen label, for example Run. */
  label: string;
  distanceKm: number | null;
  durationS: number | null;
  paceSPerKm: number | null;
  kcal: number | null;
  sourceText: string;
};

export type QuickLogMeal = {
  kind: "meal";
  description: string;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  sourceText: string;
};

export type QuickLogEntry = QuickLogActivity | QuickLogMeal;

export type QuickLogResult = {
  entries: QuickLogEntry[];
  unread: string[];
  sourceText: string;
};

export type QuickLogOptions = {
  weightKg?: number | null;
  customFoods?: readonly CustomFood[];
};

/* MET values from the Compendium of Physical Activities, fixed per activity. */
export const ACTIVITY_MET: Readonly<Record<string, number>> = {
  run: 10.5,
  walk: 3.5,
  cycle: 6.8,
  swim: 5.8,
  yoga: 2.5,
  gym: 5,
  hike: 6,
  dance: 5,
};

const ACTIVITY_LABELS: Readonly<Record<string, string>> = {
  run: "Run",
  walk: "Walk",
  cycle: "Cycle",
  swim: "Swim",
  yoga: "Yoga",
  gym: "Gym",
  hike: "Hike",
  dance: "Dance",
  other: "Other",
};

export function activityLabel(activity: string): string {
  const key = activity.trim().toLowerCase();
  if (ACTIVITY_LABELS[key]) return ACTIVITY_LABELS[key];
  return key ? `${key.charAt(0).toUpperCase()}${key.slice(1)}` : "Activity";
}

export function activityPace(distanceKm: number | null, durationS: number | null): number | null {
  if (distanceKm === null || distanceKm <= 0 || durationS === null) return null;
  return Math.round(durationS / distanceKm);
}

export function activityKcal(
  activity: string,
  durationS: number | null,
  weightKg: number | null,
): number | null {
  const met = ACTIVITY_MET[activity.trim().toLowerCase()];
  if (!met || weightKg === null || weightKg <= 0 || durationS === null || durationS < 0) return null;
  return Math.round(met * weightKg * (durationS / 3600));
}

type ActivityRule = {
  activity: string;
  label: string;
  pattern: RegExp;
};

const ACTIVITY_RULES: readonly ActivityRule[] = [
  {
    activity: "run",
    label: "Run",
    pattern:
      /^(?:i\s+|we\s+)?(?:went for a (?:run|jog)|iran|irene|ran|run|running|jogged|jogging|jog)\b/i,
  },
  {
    activity: "walk",
    label: "Walk",
    pattern: /^(?:i\s+|we\s+)?(?:went for a walk|walked|walkt|walk|walking)\b/i,
  },
  {
    activity: "cycle",
    label: "Cycle",
    pattern:
      /^(?:i\s+|we\s+)?(?:went for a (?:cycle|ride)|cycled|siked|cycle|cycling|biked|bike|biking)\b/i,
  },
  {
    activity: "swim",
    label: "Swim",
    pattern: /^(?:i\s+|we\s+)?(?:went for a swim|swam|swimmed|swim|swimming)\b/i,
  },
  {
    activity: "yoga",
    label: "Yoga",
    pattern: /^(?:i\s+|we\s+)?(?:did\s+)?yoga\b/i,
  },
  {
    activity: "gym",
    label: "Gym",
    pattern: /^(?:i\s+|we\s+)?(?:went to the gym|did gym|gym|worked out|lifted weights|weights)\b/i,
  },
  {
    activity: "hike",
    label: "Hike",
    pattern: /^(?:i\s+|we\s+)?(?:went for a hike|hiked|hike|hiking)\b/i,
  },
  {
    activity: "dance",
    label: "Dance",
    pattern: /^(?:i\s+|we\s+)?(?:danced|dance|dancing)\b/i,
  },
];

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

const ONES_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
] as const;

const TENS_WORDS = [
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
] as const;

const ONES_VALUES: Readonly<Record<string, number>> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};

const TENS_VALUES: Readonly<Record<string, number>> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const ONES_AFTER_TENS = ONES_WORDS.slice(1, 10).join("|");
const NUMBER_WORD_PHRASE = `(?:(?:${TENS_WORDS.join("|")})(?:[\\s-]+(?:${ONES_AFTER_TENS}))?|${ONES_WORDS.join("|")})`;

function parseNumberWordPhrase(raw: string): number | null {
  const words = raw.toLowerCase().replace(/-/g, " ").split(/\s+/);
  let total = 0;
  for (const word of words) {
    if (word in TENS_VALUES) total += TENS_VALUES[word];
    else if (word in ONES_VALUES) total += ONES_VALUES[word];
    else return null;
  }
  return total;
}

function stripLeadingFillers(text: string): string {
  let out = text.trim();
  let previous = "";
  while (out !== previous) {
    previous = out;
    out = out.replace(/^(?:to the|the|so|uh|um|and|then)\b[\s,]*/i, "").trim();
  }
  return out;
}

export function normaliseQuickLogText(text: string): string {
  const lower = text.toLowerCase().replace(/\s+/g, " ").trim();
  const stripped = stripLeadingFillers(lower);
  const withFractions = stripped
    .replace(/\b(?:an?|one)\s+hours?\s+and\s+(?:a\s+)?half\b/gi, "1.5 hours")
    .replace(
      new RegExp(`\\b(${NUMBER_WORD_PHRASE})\\s+and\\s+(?:a\\s+)?half\\b`, "gi"),
      (match, raw: string) => {
        const value = parseNumberWordPhrase(raw);
        return value === null ? match : String(value + 0.5);
      },
    )
    .replace(/\b(?:half\s+an?|an?\s+half|half)\s+hours?\b/gi, "0.5 hours");
  const withNumbers = withFractions.replace(
    new RegExp(`\\b(${NUMBER_WORD_PHRASE})\\b(?!\\s+(?:hundred|thousand|million))`, "gi"),
    (match, raw: string) => {
      const value = parseNumberWordPhrase(raw);
      return value === null ? match : String(value);
    },
  );
  return withNumbers.replace(/\s+/g, " ").trim();
}

function parseDistanceKm(text: string): number | null {
  const match =
    /(\d+(?:\.\d+)?)\s*(kilometres?|kilometers?|klicks?|clicks?|kms?|km|k|miles?|mi|metres?|meters?|m)\b/i.exec(
      text,
    );
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 0) return null;
  const unit = match[2].toLowerCase();
  let km = value;
  if (unit.startsWith("mi")) km = value * 1.609344;
  else if (/^(?:metres?|meters?|m)$/.test(unit)) km = value / 1000;
  return roundTo(km, 2);
}

function parseDurationSeconds(text: string): number | null {
  let total = 0;
  let found = false;

  const hour = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i.exec(text);
  if (hour) {
    total += Number(hour[1]) * 3600;
    found = true;
  } else if (/\bhalf an hour\b/i.test(text)) {
    total += 1800;
    found = true;
  } else if (/\b(?:an|one) hour\b/i.test(text)) {
    total += 3600;
    found = true;
  }

  const minute = /(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|min)\b/i.exec(text);
  if (minute) {
    total += Number(minute[1]) * 60;
    found = true;
  }

  const second = /(\d+(?:\.\d+)?)\s*(?:seconds?|secs?|sec)\b/i.exec(text);
  if (second) {
    total += Number(second[1]);
    found = true;
  }

  if (!found) return null;
  return Math.max(0, Math.round(total));
}

function readActivity(clause: string, weightKg: number | null): QuickLogActivity | null {
  const rule = ACTIVITY_RULES.find((item) => item.pattern.test(clause));
  if (!rule) return null;

  const distanceKm = parseDistanceKm(clause);
  const durationS = parseDurationSeconds(clause);
  if (distanceKm === null && durationS === null) return null;

  const paceSPerKm = activityPace(distanceKm, durationS);
  const kcal = activityKcal(rule.activity, durationS, weightKg);

  return {
    kind: "activity",
    activity: rule.activity,
    label: rule.label,
    distanceKm,
    durationS,
    paceSPerKm,
    kcal,
    sourceText: clause,
  };
}

const NUMBER_WORDS: Readonly<Record<string, number>> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  half: 0.5,
  some: 1,
};

const COUNT_WORD =
  "(?:\\d+(?:\\.\\d+)?|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|some)";

const UNIT_FORMS: Readonly<Record<string, { one: string; many: string }>> = {
  bowl: { one: "bowl", many: "bowls" },
  slice: { one: "slice", many: "slices" },
  glass: { one: "glass", many: "glasses" },
  cup: { one: "cup", many: "cups" },
  pot: { one: "pot", many: "pots" },
  portion: { one: "portion", many: "portions" },
  serving: { one: "serving", many: "servings" },
  piece: { one: "piece", many: "pieces" },
  plate: { one: "plate", many: "plates" },
};

const UNIT_WORD =
  "(?:bowls?|slices?|glasses?|cups?|pots?|portions?|servings?|pieces?|plates?)";

const UNIT_ALIASES: Readonly<Record<string, string>> = {
  bowl: "bowl",
  bowls: "bowl",
  slice: "slice",
  slices: "slice",
  glass: "glass",
  glasses: "glass",
  cup: "cup",
  cups: "cup",
  pot: "pot",
  pots: "pot",
  portion: "portion",
  portions: "portion",
  serving: "serving",
  servings: "serving",
  piece: "piece",
  pieces: "piece",
  plate: "plate",
  plates: "plate",
};

type FoodLookup = {
  byAlias: Map<string, Food>;
  pattern: RegExp;
};

function normalizeAlias(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFoodLookup(customFoods: readonly CustomFood[]): FoodLookup {
  const byAlias = new Map<string, Food>();
  for (const food of FOODS) {
    for (const alias of food.aliases) {
      byAlias.set(normalizeAlias(alias), food);
    }
  }
  for (const custom of customFoods) {
    const alias = normalizeAlias(custom.name);
    if (alias) byAlias.set(alias, customFoodToFood(custom));
  }

  const pattern = [...byAlias.keys()]
    .sort((a, b) => b.length - a.length)
    .map((alias) => escapeRegExp(alias).replace(/\s+/g, "\\s+"))
    .join("|");

  return {
    byAlias,
    pattern: new RegExp(
      `(?<![\\p{L}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{N}_])`,
      "giu",
    ),
  };
}

function parseCount(raw: string): number | null {
  const lower = raw.trim().toLowerCase();
  if (/^\d+(?:\.\d+)?$/.test(lower)) {
    const value = Number(lower);
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  return NUMBER_WORDS[lower] ?? null;
}

function cleanMealClause(clause: string): string {
  return clause
    .trim()
    .replace(/^(?:i|we)\s+(?:ate|had|drank|have|took)\s+/i, "")
    .replace(/^(?:ate|had|drank)\s+/i, "")
    .replace(
      /\s+(?:for|at)\s+(?:breakfast|lunch|dinner|supper|a snack|snack|today|this morning|this afternoon|this evening)\b.*$/i,
      "",
    )
    .replace(/\s+(?:today|this morning|this afternoon|this evening)\b.*$/i, "")
    .replace(/\s+please$/i, "")
    .trim();
}

type ParsedPortion = {
  multiplier: number;
  unitKey: string | null;
  remainder: string;
};

function parsePortion(prefix: string, food: Food): ParsedPortion | null {
  const text = prefix.trim().toLowerCase();
  if (text === "") {
    return { multiplier: 1, unitKey: null, remainder: "" };
  }

  const patterns: RegExp[] = [
    new RegExp(`^(.*?)(?:(${COUNT_WORD})\\s+)?(${UNIT_WORD})\\s+of\\s*$`, "i"),
    new RegExp(`^(.*?)(?:(${COUNT_WORD})\\s+)?(${UNIT_WORD})\\s*$`, "i"),
    new RegExp(`^(.*?)(${COUNT_WORD})\\s*$`, "i"),
  ];

  for (let index = 0; index < patterns.length; index += 1) {
    const match = patterns[index].exec(text);
    if (!match) continue;
    const remainder = (match[1] ?? "").trim();
    if (index < 2) {
      const countRaw = match[2];
      const unitRaw = match[3];
      if (!unitRaw) continue;
      const multiplier = countRaw ? parseCount(countRaw) : 1;
      if (multiplier === null) continue;
      const unitKey = UNIT_ALIASES[unitRaw.toLowerCase()] ?? null;
      if (!unitKey) continue;
      return { multiplier, unitKey, remainder };
    }
    const multiplier = parseCount(match[2]);
    if (multiplier === null) continue;
    return { multiplier, unitKey: null, remainder };
  }

  return { multiplier: 1, unitKey: null, remainder: text };
}

function formatCount(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(roundTo(value, 2));
}

function portionDescription(multiplier: number, unitKey: string | null, food: Food): string {
  if (food.customId) {
    return `${customPortionUnitLabel(food, multiplier)} of ${food.name}`;
  }
  const count = formatCount(multiplier);
  const unit = unitKey ? (UNIT_FORMS[unitKey] ?? food.unit) : food.unit;
  const unitWord = multiplier === 1 ? unit.one : unit.many;
  if (unit.one === food.name) return `${count} ${unitWord}`;
  return `${count} ${unitWord} of ${food.name}`;
}

function readMeal(clause: string, lookup: FoodLookup): QuickLogMeal | null {
  const cleaned = cleanMealClause(clause);
  if (!cleaned) return null;

  lookup.pattern.lastIndex = 0;
  const matches = [...cleaned.matchAll(lookup.pattern)];
  if (matches.length !== 1) return null;

  const match = matches[0];
  const alias = normalizeAlias(match[0]);
  const food = lookup.byAlias.get(alias);
  if (!food || match.index === undefined) return null;

  const prefix = cleaned.slice(0, match.index);
  const suffix = cleaned.slice(match.index + match[0].length).trim();
  if (suffix !== "") return null;

  const portion = parsePortion(prefix, food);
  if (!portion || portion.remainder.trim() !== "") return null;

  const multiplier = portion.multiplier;
  return {
    kind: "meal",
    description: portionDescription(multiplier, portion.unitKey, food),
    kcal: Math.round(food.kcal * multiplier),
    proteinG: food.proteinG === null ? null : roundTo(food.proteinG * multiplier, 1),
    carbsG: food.carbsG === null ? null : roundTo(food.carbsG * multiplier, 1),
    fatG: food.fatG === null ? null : roundTo(food.fatG * multiplier, 1),
    sourceText: clause,
  };
}

function splitClauses(text: string): string[] {
  const timeAfterAnd =
    `(?:(?:\\d+(?:\\.\\d+)?|${NUMBER_WORD_PHRASE}|an?)\\s+` +
    `(?:hours?|hrs?|h|minutes?|mins?|min|seconds?|secs?|sec)\\b|` +
    `half\\s+an?\\s+hour\\b|an?\\s+hour\\b|an?\\s+half\\s+hours?\\b)`;
  const splitter = new RegExp(
    [
      "[,;\\n]+",
      "\\.(?=\\s|$)",
      "\\s+(?:with|then)\\s+",
      `\\s+and\\s+(?!${timeAfterAnd})`,
    ].join("|"),
    "gi",
  );
  return text
    .split(splitter)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function readQuickLog(text: string, options: QuickLogOptions = {}): QuickLogResult {
  const sourceText = text.trim();
  if (!sourceText) return { entries: [], unread: [], sourceText: "" };

  const weightKg =
    typeof options.weightKg === "number" && Number.isFinite(options.weightKg) && options.weightKg > 0
      ? options.weightKg
      : null;
  const customFoods = Array.isArray(options.customFoods) ? options.customFoods : [];
  const lookup = buildFoodLookup(customFoods);

  const entries: QuickLogEntry[] = [];
  const unread: string[] = [];

  for (const rawClause of splitClauses(sourceText)) {
    const clause = normaliseQuickLogText(rawClause);
    if (!clause) continue;
    const activity = readActivity(clause, weightKg);
    if (activity) {
      entries.push(activity);
      continue;
    }
    const meal = readMeal(clause, lookup);
    if (meal) {
      entries.push(meal);
      continue;
    }
    unread.push(rawClause.trim());
  }

  return { entries, unread, sourceText };
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(secs)}`;
  return `${minutes}:${pad(secs)}`;
}

export function formatPace(secondsPerKm: number): string {
  const total = Math.max(0, Math.round(secondsPerKm));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function formatActivityLine(entry: QuickLogActivity): string {
  const amount: string[] = [];
  if (entry.distanceKm !== null) amount.push(`${entry.distanceKm.toFixed(1)} km`);
  if (entry.durationS !== null) amount.push(formatDuration(entry.durationS));

  let line = entry.label;
  if (amount.length > 0) line += `, ${amount.join(" · ")}`;
  if (entry.paceSPerKm !== null) line += `, ${formatPace(entry.paceSPerKm)} per km`;
  if (entry.kcal !== null) line += ` · ${entry.kcal} kcal`;
  return line;
}

export function formatMealLine(entry: QuickLogMeal): string {
  return entry.kcal !== null ? `${entry.description} · ${entry.kcal} kcal` : entry.description;
}
