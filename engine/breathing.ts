/*
 * Tap-to-count breathing: a 15-second window, scaled to breaths per minute.
 * Pure rules shared by the screen and the tests. A count is only scaled when
 * the full window has finished; early stops return the tap count without a
 * made-up rate.
 */

import { breathingResultText, type WhoIsHurt } from "./wording";

export const BREATHING_WINDOW_SECONDS = 15;
export const BREATHING_WINDOW_MS = BREATHING_WINDOW_SECONDS * 1000;
export const BREATHING_SLOW_MAX = 8;
export const BREATHING_FAST_MIN = 25;

export type BreathingStatus = "ready" | "counting" | "incomplete" | "none" | "slow" | "normal" | "fast";

export type BreathingResult = {
  tapCount: number;
  elapsedMs: number;
  complete: boolean;
  breathsPerMinute: number | null;
  status: BreathingStatus;
  warning: boolean;
  level: "urgent" | null;
  headline: string;
  message: string;
};

function safeCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function safeElapsed(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

/* Count only taps that happened inside the 15-second window. */
export function countBreathsInWindow(
  tapTimesMs: readonly number[],
  startedAtMs: number,
  nowMs: number,
): number {
  if (!Number.isFinite(startedAtMs) || !Number.isFinite(nowMs)) return 0;
  const end = Math.min(nowMs, startedAtMs + BREATHING_WINDOW_MS);
  if (end < startedAtMs) return 0;
  return tapTimesMs.filter(
    (time) => Number.isFinite(time) && time >= startedAtMs && time <= end,
  ).length;
}

export function breathingResult(
  tapCount: number,
  elapsedMs: number,
  who: WhoIsHurt = "someone_else",
): BreathingResult {
  const taps = safeCount(tapCount);
  const elapsed = safeElapsed(elapsedMs);

  if (elapsed < BREATHING_WINDOW_MS) {
    const text = breathingResultText("incomplete", who);
    return {
      tapCount: taps,
      elapsedMs: elapsed,
      complete: false,
      breathsPerMinute: null,
      status: "incomplete",
      warning: false,
      level: null,
      headline: text.headline,
      message: text.message,
    };
  }

  const bpm = taps * (60 / BREATHING_WINDOW_SECONDS);

  if (taps === 0) {
    const text = breathingResultText("none", who);
    return {
      tapCount: taps,
      elapsedMs: elapsed,
      complete: true,
      breathsPerMinute: 0,
      status: "none",
      warning: true,
      level: "urgent",
      headline: text.headline,
      message: text.message,
    };
  }

  if (bpm <= BREATHING_SLOW_MAX) {
    const text = breathingResultText("slow", who);
    return {
      tapCount: taps,
      elapsedMs: elapsed,
      complete: true,
      breathsPerMinute: bpm,
      status: "slow",
      warning: true,
      level: "urgent",
      headline: text.headline,
      message: text.message,
    };
  }

  if (bpm >= BREATHING_FAST_MIN) {
    const text = breathingResultText("fast", who);
    return {
      tapCount: taps,
      elapsedMs: elapsed,
      complete: true,
      breathsPerMinute: bpm,
      status: "fast",
      warning: true,
      level: "urgent",
      headline: text.headline,
      message: text.message,
    };
  }

  const text = breathingResultText("normal", who);
  return {
    tapCount: taps,
    elapsedMs: elapsed,
    complete: true,
    breathsPerMinute: bpm,
    status: "normal",
    warning: false,
    level: null,
    headline: text.headline,
    message: text.message,
  };
}

export function breathingResultFromTaps(
  tapTimesMs: readonly number[],
  startedAtMs: number,
  nowMs: number,
  who: WhoIsHurt = "someone_else",
): BreathingResult {
  return breathingResult(
    countBreathsInWindow(tapTimesMs, startedAtMs, nowMs),
    nowMs - startedAtMs,
    who,
  );
}

/* "0:15", "0:09", "0:00" in DM Mono on the count screen. */
export function formatBreathingCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(
    0,
    Math.ceil((Number.isFinite(remainingMs) ? remainingMs : 0) / 1000),
  );
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
