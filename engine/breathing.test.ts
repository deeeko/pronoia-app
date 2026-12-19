import test from "node:test";
import assert from "node:assert/strict";
import {
  BREATHING_WINDOW_MS,
  breathingResult,
  breathingResultFromTaps,
  countBreathsInWindow,
  formatBreathingCountdown,
} from "./breathing";

test("breathing count scales taps over 15 seconds to breaths per minute", () => {
  const normal = breathingResult(4, BREATHING_WINDOW_MS);
  assert.equal(normal.tapCount, 4);
  assert.equal(normal.complete, true);
  assert.equal(normal.breathsPerMinute, 16);
  assert.equal(normal.status, "normal");
  assert.equal(normal.warning, false);
  assert.equal(normal.level, null);
  assert.equal(normal.headline, "Breathing looks normal for now.");
  assert.equal(normal.message, "Keep watching.");
});

test("breathing warnings cover slow, fast and zero", () => {
  const slow = breathingResult(2, 15_000);
  assert.equal(slow.breathsPerMinute, 8);
  assert.equal(slow.status, "slow");
  assert.equal(slow.warning, true);
  assert.equal(slow.level, "urgent");
  assert.equal(slow.headline, "Breathing is very slow.");

  const fast = breathingResult(7, 15_000);
  assert.equal(fast.breathsPerMinute, 28);
  assert.equal(fast.status, "fast");
  assert.equal(fast.warning, true);
  assert.equal(fast.level, "urgent");
  assert.equal(fast.headline, "Breathing is very fast.");

  const zero = breathingResult(0, 15_000);
  assert.equal(zero.breathsPerMinute, 0);
  assert.equal(zero.status, "none");
  assert.equal(zero.warning, true);
  assert.equal(zero.level, "urgent");
  assert.equal(zero.headline, "No breaths seen.");
});

test("breathing boundaries: 9 to 24 is normal, 8 and over 24 warn", () => {
  // count * 4: 2 taps = 8, 3 taps = 12, 6 taps = 24, 7 taps = 28.
  assert.equal(breathingResult(2, 15_000).warning, true);
  assert.equal(breathingResult(2, 15_000).status, "slow");
  assert.equal(breathingResult(3, 15_000).warning, false);
  assert.equal(breathingResult(3, 15_000).breathsPerMinute, 12);
  assert.equal(breathingResult(6, 15_000).warning, false);
  assert.equal(breathingResult(6, 15_000).breathsPerMinute, 24);
  assert.equal(breathingResult(7, 15_000).warning, true);
  assert.equal(breathingResult(7, 15_000).status, "fast");
});

test("early finish does not scale and keeps the tap count", () => {
  const early = breathingResult(3, 9_000);
  assert.equal(early.tapCount, 3);
  assert.equal(early.complete, false);
  assert.equal(early.breathsPerMinute, null);
  assert.equal(early.status, "incomplete");
  assert.equal(early.warning, false);
  assert.equal(early.level, null);
  assert.equal(early.headline, "Keep going for the full 15 seconds.");
});

test("countBreathsInWindow ignores taps outside the window", () => {
  const start = 1_000;
  const taps = [500, 1_000, 2_500, 5_000, 16_000, 16_500];
  assert.equal(countBreathsInWindow(taps, start, start + 15_000), 4);
  assert.equal(countBreathsInWindow(taps, start, start + 4_000), 3);
  assert.equal(breathingResultFromTaps(taps, start, start + 15_000).breathsPerMinute, 16);
});

test("breathing result wording follows who is hurt", () => {
  assert.equal(breathingResult(2, 15_000, "me").headline, "Your breathing is very slow.");
  assert.equal(breathingResult(2, 15_000, "with_pronoia").headline, "Breathing is very slow.");
  assert.equal(breathingResult(0, 15_000, "me").headline, "No breaths counted.");
  assert.equal(breathingResult(4, 15_000, "me").headline, "Your breathing looks normal for now.");
  assert.equal(breathingResult(4, 15_000, "someone_else").headline, "Breathing looks normal for now.");
});

test("breathing countdown formats in DM Mono style", () => {
  assert.equal(formatBreathingCountdown(15_000), "0:15");
  assert.equal(formatBreathingCountdown(9_100), "0:10");
  assert.equal(formatBreathingCountdown(0), "0:00");
  assert.equal(formatBreathingCountdown(-5), "0:00");
});
