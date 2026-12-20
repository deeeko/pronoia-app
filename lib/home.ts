/*
 * Home (UI-BRIEF section 5): the words and numbers the dashboard shows, worked
 * out from the owner's own data. Pure functions, so the page and the preview
 * agree and nothing here invents a number.
 */
import { BUILT_STEPS, STEP_KEYS, type JoinStepNumber } from "./joining";

/* Only steps that have a screen count, so the record can reach 100%. */
export const TOTAL_STEPS = BUILT_STEPS.length;

/* How each step reads after "Next:" on the record card. */
const NEXT_LABELS: Record<JoinStepNumber, string> = {
  1: "who you are",
  2: "your body",
  3: "your emergency essentials",
  4: "your health history",
  5: "your lifestyle",
  6: "your people",
  7: "your wishes",
  8: "what a stranger sees",
};

export type RecordProgress = {
  done: number;
  total: number;
  percent: number;
  /** "your body", or null when every step with a screen is done. */
  next: string | null;
};

export function recordProgress(keys: readonly string[] | null | undefined): RecordProgress {
  const set = new Set(keys ?? []);
  const done = BUILT_STEPS.filter((n) => set.has(STEP_KEYS[n]));
  const nextStep = BUILT_STEPS.find((n) => !set.has(STEP_KEYS[n]));
  return {
    done: done.length,
    total: TOTAL_STEPS,
    percent: Math.round((done.length / TOTAL_STEPS) * 100),
    next: nextStep ? NEXT_LABELS[nextStep] : null,
  };
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/* "6, three severe" as on the approved design; "6" when none is severe. */
export function allergiesValue(count: number, severe: number): string {
  if (severe <= 0) return String(count);
  const word = severe < WORDS.length ? WORDS[severe] : String(severe);
  return `${count}, ${word} severe`;
}

/* ---------- This week (real numbers from activity_log and meal_log) ---------- */

export type WeekSummary = {
  /** Active minutes for Monday to Sunday. */
  minutesByDay: [number, number, number, number, number, number, number];
  meals: number;
  daysLogged: number;
};

export const WEEK_TARGET_MINUTES = 150;

export const EMPTY_WEEK: WeekSummary = {
  minutesByDay: [0, 0, 0, 0, 0, 0, 0],
  meals: 0,
  daysLogged: 0,
};

export function weekMinutes(week: WeekSummary): number {
  return week.minutesByDay.reduce((a, b) => a + b, 0);
}

export type WeekActivityLog = {
  created_at: string;
  duration_s: number | string | null;
};

export type WeekMealLog = {
  created_at: string;
};

/* Monday 00:00 in the same clock as the date given. */
export function startOfWeekMonday(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - weekdayIndex(start));
  return start;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/* Real numbers for This week, from the owner's activity and meal logs. */
export function weekSummaryFromLogs(
  activities: readonly WeekActivityLog[],
  meals: readonly WeekMealLog[],
  now: Date,
): WeekSummary {
  const start = startOfWeekMonday(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  const secondsByDay = [0, 0, 0, 0, 0, 0, 0];
  const days = new Set<string>();

  const inWeek = (value: string): Date | null => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    if (date < start || date >= end) return null;
    return date;
  };

  for (const activity of activities) {
    const date = inWeek(activity.created_at);
    if (!date) continue;
    const seconds = Math.max(0, Number(activity.duration_s ?? 0) || 0);
    secondsByDay[weekdayIndex(date)] += seconds;
    days.add(dayKey(date));
  }

  let mealCount = 0;
  for (const meal of meals) {
    const date = inWeek(meal.created_at);
    if (!date) continue;
    mealCount += 1;
    days.add(dayKey(date));
  }

  return {
    minutesByDay: secondsByDay.map((seconds) => Math.round(seconds / 60)) as WeekSummary["minutesByDay"],
    meals: mealCount,
    daysLogged: days.size,
  };
}

/* ---------- greeting and date, in the owner's own time zone ---------- */

export function greetingFor(date: Date): string {
  const h = date.getHours();
  if (h < 5) return "Good evening";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/* "Wed 16 Dec" */
export function shortDate(date: Date): string {
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const month = date.toLocaleDateString("en-GB", { month: "short" });
  return `${weekday} ${date.getDate()} ${month}`;
}

/* Monday is 0, Sunday is 6. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}
