/* Step 1 rules, shared by the screen (to answer at once) and the server (which decides). */

export const SEX_CHOICES = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "intersex", label: "Intersex" },
] as const;

export type SexValue = (typeof SEX_CHOICES)[number]["value"] | "not_answered";

export function isSexValue(v: unknown): v is SexValue {
  return v === "not_answered" || SEX_CHOICES.some((c) => c.value === v);
}

export const NAME_MAX = 200;

/* One line of text: newlines and runs of spaces become single spaces. */
export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
}

export type DobResult =
  | { kind: "empty" }
  | { kind: "partial" }
  | { kind: "invalid"; message: string }
  | { kind: "ok"; iso: string; day: number; month: number; year: number };

export const UNDER_18_MESSAGE =
  "Pronoia accounts are for adults. Emergency help works without one.";

/* Day, month and year as typed. `today` is passed in so the rule stays testable. */
export function checkDob(day: string, month: string, year: string, today: Date = new Date()): DobResult {
  const d = day.trim();
  const m = month.trim();
  const y = year.trim();
  if (!d && !m && !y) return { kind: "empty" };
  if (!d || !m || y.length < 4) return { kind: "partial" };
  if (!/^\d{1,2}$/.test(d) || !/^\d{1,2}$/.test(m) || !/^\d{4}$/.test(y)) {
    return { kind: "invalid", message: "Use numbers only: day, month, then the year in four digits." };
  }
  const dn = Number(d);
  const mn = Number(m);
  const yn = Number(y);
  if (mn < 1 || mn > 12) return { kind: "invalid", message: "The month is a number from 1 to 12." };
  if (yn < 1900) return { kind: "invalid", message: "Check the year: it should be 1900 or later." };
  const date = new Date(Date.UTC(yn, mn - 1, dn));
  if (dn < 1 || date.getUTCMonth() !== mn - 1 || date.getUTCDate() !== dn) {
    return { kind: "invalid", message: "That day does not exist in that month." };
  }
  const t = { y: today.getUTCFullYear(), m: today.getUTCMonth() + 1, d: today.getUTCDate() };
  if (yn > t.y || (yn === t.y && (mn > t.m || (mn === t.m && dn > t.d)))) {
    return { kind: "invalid", message: "The date of birth can't be in the future." };
  }
  const age = t.y - yn - (t.m < mn || (t.m === mn && t.d < dn) ? 1 : 0);
  if (age < 18) return { kind: "invalid", message: UNDER_18_MESSAGE };
  const iso = `${y}-${String(mn).padStart(2, "0")}-${String(dn).padStart(2, "0")}`;
  return { kind: "ok", iso, day: dn, month: mn, year: yn };
}
