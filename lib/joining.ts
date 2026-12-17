/*
 * The joining steps (UI-BRIEF section 4). Steps 1, 2, 3 and 8 are needed to start;
 * 4 to 7 come later from Record and are never ticked during joining.
 * Progress is kept in profiles.profile_steps_completed as the step keys below, so
 * leaving and coming back opens the first needed step that is not done yet.
 */
export type JoinStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const STEP_KEYS: Record<JoinStepNumber, string> = {
  1: "identity",
  2: "body",
  3: "essentials",
  4: "history",
  5: "lifestyle",
  6: "people",
  7: "wishes",
  8: "sharing",
};

export const REQUIRED_STEPS: JoinStepNumber[] = [1, 2, 3, 8];
export const LATER_STEPS: JoinStepNumber[] = [4, 5, 6, 7];

/* Steps that have a screen so far. Grows as phase B2 is built. */
export const BUILT_STEPS: JoinStepNumber[] = [1, 2, 3, 8];

export function stepPath(n: JoinStepNumber): string {
  return `/join/${n}`;
}

/* Done steps as numbers, leaving out 4–7 (never ticked during joining). */
export function completedSteps(keys: readonly string[] | null | undefined): JoinStepNumber[] {
  const set = new Set(keys ?? []);
  return REQUIRED_STEPS.filter((n) => set.has(STEP_KEYS[n]));
}

/* Where an owner picks up: the first needed step not done yet, if its screen exists. */
export function resumePath(keys: readonly string[] | null | undefined): string | null {
  const done = new Set(completedSteps(keys));
  const next = REQUIRED_STEPS.find((n) => !done.has(n));
  if (!next) return null;
  return BUILT_STEPS.includes(next) ? stepPath(next) : null;
}

/* Where Next goes from a step: the next needed step with a screen, else Home. */
export function pathAfter(n: JoinStepNumber): string {
  const later = REQUIRED_STEPS.filter((s) => s > n);
  const next = later.find((s) => BUILT_STEPS.includes(s));
  return next ? stepPath(next) : "/app";
}
