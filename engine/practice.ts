/*
 * The practice drill's fixed case and pure timing helpers. A drill uses the
 * same emergency flow, but with an invented casualty and no real alerts.
 */

export const PRACTICE_BAND_TEXT = "Practice. Nothing is real and no one is alerted.";

export const PRACTICE_CASE = {
  name: "Sam",
  age: 45,
  line: "Sam, 45, collapsed at home",
  vitalsLine: "Sample vitals are invented: breathing 18 a minute, pulse 92 a minute.",
} as const;

export type PracticeStepKey =
  | "who"
  | "what"
  | "questions"
  | "urgency"
  | "call"
  | "calltaker"
  | "map"
  | "firstaid";

export const PRACTICE_STEP_ORDER: readonly PracticeStepKey[] = [
  "who",
  "what",
  "questions",
  "urgency",
  "call",
  "calltaker",
  "map",
  "firstaid",
];

export const PRACTICE_STEP_LABELS: Readonly<Record<PracticeStepKey, string>> = {
  who: "Who is hurt",
  what: "What happened",
  questions: "Questions",
  urgency: "What to do now",
  call: "Call",
  calltaker: "Call-taker",
  map: "Nearest place",
  firstaid: "First aid",
};

export type PracticeStepSpan = {
  step: PracticeStepKey;
  startedAt: number;
  endedAt: number;
};

export type PracticeStepTiming = {
  step: PracticeStepKey;
  label: string;
  durationMs: number;
};

export type PracticeSummary = {
  steps: PracticeStepTiming[];
  totalMs: number;
  firstWordsToFirstInstructionMs: number | null;
  nextTry: string;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function safeDurationMs(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

/* "0:07", "1:23" or "1:02:03" in DM Mono on the debrief. */
export function formatPracticeDuration(ms: number): string {
  const totalSeconds = Math.floor(safeDurationMs(ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${minutes}:${pad(seconds)}`;
}

/* Plain words for the timeline detail: "took 45 s", "took 1 min 5 s". */
export function formatPracticeDurationWords(ms: number): string {
  const totalSeconds = Math.floor(safeDurationMs(ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0 && seconds > 0) return `${minutes} min ${seconds} s`;
  if (minutes > 0) return `${minutes} min`;
  return `${seconds} s`;
}

export function formatPracticeTimelineDetail(ms: number): string {
  return `took ${formatPracticeDurationWords(ms)}`;
}

export function practiceNextTry(summary: {
  steps: readonly PracticeStepTiming[];
  totalMs: number;
  firstWordsToFirstInstructionMs: number | null;
}): string {
  if (summary.firstWordsToFirstInstructionMs === null) {
    return "Try again and type what happened in one short sentence.";
  }
  if (summary.firstWordsToFirstInstructionMs > 60_000) {
    return "Try again and say what happened in one short sentence first.";
  }
  const slowest = [...summary.steps].sort((a, b) => b.durationMs - a.durationMs)[0];
  if (slowest?.step === "questions" && slowest.durationMs > 30_000) {
    return "Try again and answer each question with one tap.";
  }
  return "Try again and keep each answer short.";
}

export function summarizePractice(input: {
  startedAt: number;
  finishedAt: number;
  stepSpans: readonly PracticeStepSpan[];
  firstWordsAt: number | null;
  firstInstructionAt: number | null;
}): PracticeSummary {
  const totals = new Map<PracticeStepKey, number>();

  for (const span of input.stepSpans) {
    if (!(span.step in PRACTICE_STEP_LABELS)) continue;
    const duration =
      Number.isFinite(span.startedAt) && Number.isFinite(span.endedAt)
        ? Math.max(0, span.endedAt - span.startedAt)
        : 0;
    totals.set(span.step, (totals.get(span.step) ?? 0) + duration);
  }

  const steps = PRACTICE_STEP_ORDER.map((step) => ({
    step,
    label: PRACTICE_STEP_LABELS[step],
    durationMs: totals.get(step) ?? 0,
  }));

  const totalMs =
    Number.isFinite(input.startedAt) && Number.isFinite(input.finishedAt)
      ? Math.max(0, input.finishedAt - input.startedAt)
      : 0;

  const firstWordsToFirstInstructionMs =
    typeof input.firstWordsAt === "number" &&
    Number.isFinite(input.firstWordsAt) &&
    typeof input.firstInstructionAt === "number" &&
    Number.isFinite(input.firstInstructionAt)
      ? Math.max(0, input.firstInstructionAt - input.firstWordsAt)
      : null;

  return {
    steps,
    totalMs,
    firstWordsToFirstInstructionMs,
    nextTry: practiceNextTry({ steps, totalMs, firstWordsToFirstInstructionMs }),
  };
}
