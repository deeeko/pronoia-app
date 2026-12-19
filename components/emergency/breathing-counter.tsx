"use client";

import * as React from "react";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import {
  BREATHING_WINDOW_MS,
  breathingResult,
  formatBreathingCountdown,
  type BreathingResult,
} from "@/engine/breathing";
import {
  breathingHeading,
  breathingReadyText,
  breathingTapInstruction,
  type WhoIsHurt,
} from "@/engine/wording";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)]`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;

export type BreathingPreviewState = "ready" | "counting" | "warning" | "normal";

export function BreathingCounter({
  who,
  onBack,
  onResult,
  sample = false,
  previewState,
}: {
  who: WhoIsHurt;
  onBack: () => void;
  onResult?: (result: BreathingResult | null) => void;
  sample?: boolean;
  previewState?: BreathingPreviewState;
}) {
  const [phase, setPhase] = React.useState<"ready" | "counting" | "result">("ready");
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [now, setNow] = React.useState(0);
  const [tapCount, setTapCount] = React.useState(0);
  const [result, setResult] = React.useState<BreathingResult | null>(null);
  const tapCountRef = React.useRef(0);
  const finishedRef = React.useRef(false);
  const onResultRef = React.useRef(onResult);

  React.useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  React.useEffect(() => {
    if (!previewState) return;
    if (previewState === "counting") {
      const start = Date.now() - 5_000;
      tapCountRef.current = 3;
      finishedRef.current = false;
      setStartedAt(start);
      setNow(Date.now());
      setTapCount(3);
      setPhase("counting");
      return;
    }
    if (previewState === "warning") {
      finishedRef.current = true;
      setResult(breathingResult(2, BREATHING_WINDOW_MS, who));
      setPhase("result");
      return;
    }
    if (previewState === "normal") {
      finishedRef.current = true;
      setResult(breathingResult(4, BREATHING_WINDOW_MS, who));
      setPhase("result");
    }
  }, [previewState, who]);

  const finish = React.useCallback((elapsedMs: number, taps: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const outcome = breathingResult(taps, elapsedMs, who);
    setResult(outcome);
    setPhase("result");
    onResultRef.current?.(outcome);
  }, [who]);

  React.useEffect(() => {
    if (phase !== "counting" || startedAt === null) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current - startedAt >= BREATHING_WINDOW_MS) {
        finish(current - startedAt, tapCountRef.current);
      }
    };
    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [phase, startedAt, finish]);

  const start = () => {
    const startMs = Date.now();
    tapCountRef.current = 0;
    finishedRef.current = false;
    setTapCount(0);
    setResult(null);
    setStartedAt(startMs);
    setNow(startMs);
    setPhase("counting");
    onResultRef.current?.(null);
  };

  const tap = () => {
    if (phase !== "counting" || startedAt === null) return;
    const current = Date.now();
    if (current - startedAt > BREATHING_WINDOW_MS) return;
    tapCountRef.current += 1;
    setTapCount(tapCountRef.current);
  };

  const stopEarly = () => {
    if (phase !== "counting" || startedAt === null) return;
    finish(Date.now() - startedAt, tapCountRef.current);
  };

  const elapsedMs = startedAt === null ? 0 : Math.max(0, now - startedAt);
  const remainingMs = Math.max(0, BREATHING_WINDOW_MS - elapsedMs);

  return (
    <section
      aria-labelledby="breathingHeading"
      className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="breathingHeading" className="text-[length:var(--t-section)]">
          {breathingHeading(who)}
        </h2>
        {sample ? (
          <Tag tone="plain" className="border border-[var(--border)]">
            Sample
          </Tag>
        ) : null}
      </div>

      {phase === "ready" ? (
        <>
          <p className="mt-2 text-[var(--muted-foreground)]">{breathingReadyText(who)}</p>
          <div className="mt-4 grid gap-3">
            <button type="button" onClick={start} className={primaryButton}>
              Start counting
            </button>
            <button type="button" onClick={onBack} className={outlineButton}>
              Back
            </button>
          </div>
        </>
      ) : null}

      {phase === "counting" ? (
        <>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                Time left
              </p>
              <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
                {formatBreathingCountdown(remainingMs)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                Breaths counted
              </p>
              <p
                aria-live="polite"
                className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums"
              >
                {tapCount}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={tap}
            aria-label={breathingTapInstruction(who)}
            aria-keyshortcuts="Space Enter"
            className={`mt-4 flex min-h-[144px] w-full flex-col items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 py-6 text-center text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.98] ${focusRing}`}
          >
            <span className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
              {breathingTapInstruction(who)}
            </span>
            <span className="mt-2 text-[length:var(--t-small)] font-bold text-[var(--on-dark-muted)]">
              Press Space or Enter on a keyboard.
            </span>
          </button>

          <div className="mt-3">
            <button type="button" onClick={stopEarly} className={outlineButton}>
              Stop early
            </button>
          </div>
        </>
      ) : null}

      {phase === "result" && result ? (
        <div className="mt-4 grid gap-3">
          <div role="status" aria-live="polite" className="grid gap-3">
            {result.complete && result.breathsPerMinute !== null ? (
              <div className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4 text-center">
                <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                  Breaths per minute
                </p>
                <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-display)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
                  {result.breathsPerMinute}
                </p>
                <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  {result.tapCount} breath{result.tapCount === 1 ? "" : "s"} counted in 15 seconds.
                </p>
              </div>
            ) : (
              <div className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4 text-center">
                <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                  Breaths counted
                </p>
                <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
                  {result.tapCount}
                </p>
                <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Count not finished.
                </p>
              </div>
            )}

            <Notice kind={result.warning ? "warning" : result.complete ? "saved" : "info"}>
              <b className="font-[family-name:var(--fh)] font-extrabold">{result.headline}</b>{" "}
              {result.message}
            </Notice>
          </div>

          <div className="grid gap-3">
            <button type="button" onClick={start} className={primaryButton}>
              Do it again
            </button>
            <button type="button" onClick={onBack} className={outlineButton}>
              Back
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
