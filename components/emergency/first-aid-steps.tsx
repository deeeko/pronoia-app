"use client";

import * as React from "react";
import { Phone } from "lucide-react";
import type { RegionPack } from "@/lib/regions";
import { FIRST_AID_CALL_NOTE } from "@/engine/first-aid";
import {
  firstAidStepTimer,
  recordWarnings,
  type EmergencyAnswers,
  type EmergencyRecord,
  type EmergencyTileKey,
  type WhoIsHurt,
} from "@/engine/emergency";
import { firstAidOutcomeFor } from "@/engine/wording";
import { CompressionBeat } from "./compression-beat";
import { speakText, speechSupported, stopSpeech } from "./speech";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)] disabled:pointer-events-none disabled:opacity-50`;
const emergencyButton = `${bigButton} bg-[var(--emergency)] text-[var(--emergency-foreground)]`;

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function EmergencyFirstAid({
  answers,
  record,
  who,
  tiles,
  pack,
  practice = false,
  onBack,
  onRestart,
  onFinish,
  voiceOn,
  voiceSpeed,
}: {
  answers: EmergencyAnswers;
  record: EmergencyRecord | null;
  who: WhoIsHurt;
  tiles: EmergencyTileKey[];
  pack: RegionPack;
  practice?: boolean;
  onBack: () => void;
  onRestart: () => void;
  onFinish?: () => void;
  voiceOn: boolean;
  voiceSpeed: number;
}) {
  const outcome = React.useMemo(() => firstAidOutcomeFor(answers, who), [answers, who]);
  const warnings = React.useMemo(
    () => recordWarnings(record, { who, tiles, outcome: outcome.id }),
    [record, who, tiles, outcome.id],
  );
  const [stage, setStage] = React.useState<"steps" | "done">("steps");
  const [stepIndex, setStepIndex] = React.useState(0);
  const [timerSeconds, setTimerSeconds] = React.useState(0);
  const [timerRunning, setTimerRunning] = React.useState(false);
  const [canSpeak, setCanSpeak] = React.useState(false);

  const stepTimer = firstAidStepTimer(outcome.id, stepIndex);

  React.useEffect(() => {
    setCanSpeak(speechSupported());
  }, []);

  React.useEffect(() => {
    setTimerSeconds(stepTimer ? stepTimer.minutes * 60 : 0);
    setTimerRunning(false);
  }, [stepIndex, outcome.id, stepTimer?.minutes]);

  React.useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  React.useEffect(() => {
    if (stage !== "steps" || !voiceOn || !canSpeak) {
      stopSpeech();
      return;
    }
    speakText(outcome.steps[stepIndex], { rate: voiceSpeed, emergency: true });
    return () => stopSpeech();
  }, [stage, stepIndex, voiceOn, canSpeak, voiceSpeed, outcome.steps]);

  const back = () => {
    if (stepIndex > 0) setStepIndex(stepIndex - 1);
    else onBack();
  };

  const next = () => {
    if (stepIndex < outcome.steps.length - 1) {
      setStepIndex(stepIndex + 1);
    } else if (practice && onFinish) {
      onFinish();
    } else {
      setStage("done");
    }
  };

  if (stage === "done") {
    return (
      <section
        aria-labelledby="firstAidDone"
        className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          First aid steps finished
        </p>
        <h2 id="firstAidDone" className="mt-2 text-[length:var(--t-section)]">
          {outcome.title}
        </h2>
        <p className="mt-3 font-bold">
          Call {pack.numbers.main} again if anything gets worse.
        </p>
        <div className="mt-4 grid gap-3">
          <a href={`tel:${pack.numbers.main}`} className={emergencyButton}>
            <Phone aria-hidden="true" className="size-5" />
            Call {pack.numbers.main} again
          </a>
          <button type="button" onClick={onRestart} className={outlineButton}>
            Start again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="firstAidStep"
      className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          Step {stepIndex + 1} of {outcome.steps.length}
        </p>
        <span className="rounded-[6px] bg-[var(--red-tint)] px-2 py-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          {outcome.title}
        </span>
      </div>
      <h2 id="firstAidStep" className="mt-3 text-[length:var(--t-card)] leading-snug">
        {outcome.steps[stepIndex]}
      </h2>

      {warnings.length > 0 ? (
        <div className="mt-3 grid gap-2">
          {warnings.map((warning) => (
            <p
              key={warning}
              className="rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]"
            >
              {warning}
            </p>
          ))}
        </div>
      ) : null}

      {outcome.note ? (
        <p className="mt-3 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
          {outcome.note}
        </p>
      ) : null}

      {stepTimer ? (
        <div className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
          <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
            {stepTimer.label}
          </p>
          <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium">
            {formatTime(timerSeconds)}
          </p>
          {timerSeconds === 0 && !timerRunning ? (
            <p className="mt-2 text-[length:var(--t-small)] font-bold">Time is up.</p>
          ) : null}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning(true)}
              disabled={timerRunning || timerSeconds === 0}
              className={`${primaryButton} text-[length:var(--base)]`}
            >
              Start
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(stepTimer.minutes * 60);
              }}
              className={`${outlineButton} text-[length:var(--base)]`}
            >
              Reset
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <CompressionBeat
          active={outcome.id === "cpr" && stepIndex >= 2}
          muted={!voiceOn}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={back} className={outlineButton}>
          Back
        </button>
        <button type="button" onClick={next} className={primaryButton}>
          Next
        </button>
      </div>

      <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        {FIRST_AID_CALL_NOTE}
      </p>
      {!canSpeak ? (
        <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Voice is not available in this browser. The steps are written out.
        </p>
      ) : null}
    </section>
  );
}
