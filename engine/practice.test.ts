import test from "node:test";
import assert from "node:assert/strict";
import {
  PRACTICE_STEP_LABELS,
  formatPracticeDuration,
  formatPracticeDurationWords,
  formatPracticeTimelineDetail,
  summarizePractice,
} from "./practice";

test("practice durations format as DM Mono times and plain timeline words", () => {
  assert.equal(formatPracticeDuration(0), "0:00");
  assert.equal(formatPracticeDuration(7_000), "0:07");
  assert.equal(formatPracticeDuration(65_000), "1:05");
  assert.equal(formatPracticeDuration(3_723_000), "1:02:03");
  assert.equal(formatPracticeDurationWords(45_000), "45 s");
  assert.equal(formatPracticeDurationWords(60_000), "1 min");
  assert.equal(formatPracticeDurationWords(65_000), "1 min 5 s");
  assert.equal(formatPracticeTimelineDetail(65_000), "took 1 min 5 s");
});

test("practice summary adds each step's time and the total", () => {
  const summary = summarizePractice({
    startedAt: 1_000,
    finishedAt: 61_000,
    stepSpans: [
      { step: "who", startedAt: 1_000, endedAt: 6_000 },
      { step: "what", startedAt: 6_000, endedAt: 26_000 },
      { step: "what", startedAt: 30_000, endedAt: 35_000 },
      { step: "questions", startedAt: 26_000, endedAt: 30_000 },
      { step: "urgency", startedAt: 35_000, endedAt: 40_000 },
      { step: "call", startedAt: 40_000, endedAt: 45_000 },
      { step: "calltaker", startedAt: 45_000, endedAt: 50_000 },
      { step: "map", startedAt: 50_000, endedAt: 52_000 },
      { step: "firstaid", startedAt: 52_000, endedAt: 61_000 },
    ],
    firstWordsAt: 8_000,
    firstInstructionAt: 52_000,
  });

  assert.equal(summary.totalMs, 60_000);
  assert.equal(summary.steps.length, 8);
  assert.equal(summary.steps.find((step) => step.step === "who")?.durationMs, 5_000);
  assert.equal(summary.steps.find((step) => step.step === "what")?.durationMs, 25_000);
  assert.equal(summary.steps.find((step) => step.step === "questions")?.durationMs, 4_000);
  assert.equal(summary.steps.find((step) => step.step === "firstaid")?.durationMs, 9_000);
  assert.equal(summary.steps.find((step) => step.step === "who")?.label, PRACTICE_STEP_LABELS.who);
  assert.equal(summary.firstWordsToFirstInstructionMs, 44_000);
});

test("first words to first instruction stays null when there were no words", () => {
  const summary = summarizePractice({
    startedAt: 1_000,
    finishedAt: 21_000,
    stepSpans: [{ step: "firstaid", startedAt: 11_000, endedAt: 21_000 }],
    firstWordsAt: null,
    firstInstructionAt: 11_000,
  });

  assert.equal(summary.firstWordsToFirstInstructionMs, null);
  assert.equal(summary.nextTry, "Try again and type what happened in one short sentence.");
  assert.equal(summary.steps.find((step) => step.step === "firstaid")?.durationMs, 10_000);
  assert.equal(summary.steps.find((step) => step.step === "who")?.durationMs, 0);
});

test("practice next line reacts to a slow first description or slow questions", () => {
  const slowWords = summarizePractice({
    startedAt: 0,
    finishedAt: 120_000,
    stepSpans: [{ step: "firstaid", startedAt: 80_000, endedAt: 120_000 }],
    firstWordsAt: 10_000,
    firstInstructionAt: 80_000,
  });
  assert.equal(slowWords.nextTry, "Try again and say what happened in one short sentence first.");

  const slowQuestions = summarizePractice({
    startedAt: 0,
    finishedAt: 70_000,
    stepSpans: [{ step: "questions", startedAt: 0, endedAt: 40_000 }],
    firstWordsAt: 2_000,
    firstInstructionAt: 40_000,
  });
  assert.equal(slowQuestions.nextTry, "Try again and answer each question with one tap.");
});
