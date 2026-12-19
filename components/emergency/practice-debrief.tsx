"use client";

import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import {
  PRACTICE_CASE,
  formatPracticeDuration,
  type PracticeSummary,
} from "@/engine/practice";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)]`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;

export type PracticeSaveStatus = "idle" | "saving" | "saved" | "error";

export function PracticeDebrief({
  summary,
  sample = false,
  saveStatus = "idle",
  saveError = null,
  onTryAgain,
  onRetrySave,
}: {
  summary: PracticeSummary;
  sample?: boolean;
  saveStatus?: PracticeSaveStatus;
  saveError?: string | null;
  onTryAgain: () => void;
  onRetrySave?: () => void;
}) {
  return (
    <section
      aria-labelledby="practiceDebriefHeading"
      className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="practiceDebriefHeading" className="text-[length:var(--t-section)]">
          Debrief
        </h2>
        {sample ? (
          <Tag tone="plain" className="border border-[var(--border)]">
            Sample
          </Tag>
        ) : null}
      </div>
      <p className="mt-2 text-[var(--muted-foreground)]">
        {PRACTICE_CASE.line}. Invented case.
      </p>

      <dl className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] px-3.5">
        {summary.steps.map((step) => (
          <div
            key={step.step}
            className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2.5"
          >
            <dt className="font-bold">{step.label}</dt>
            <dd className="num text-[length:var(--base)] font-medium">
              {formatPracticeDuration(step.durationMs)}
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
            Total
          </dt>
          <dd className="num text-[length:var(--t-card)] font-medium">
            {formatPracticeDuration(summary.totalMs)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          First words to first instruction
        </p>
        <p className="num mt-1 text-[length:var(--t-card)] font-medium">
          {summary.firstWordsToFirstInstructionMs === null
            ? "Not timed"
            : formatPracticeDuration(summary.firstWordsToFirstInstructionMs)}
        </p>
      </div>

      <p className="mt-4 font-bold">{summary.nextTry}</p>

      {saveStatus === "saving" ? (
        <p role="status" className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Saving to your timeline...
        </p>
      ) : null}
      {saveStatus === "saved" ? (
        <Notice kind="saved" className="mt-3" role="status">
          Saved to your timeline as a drill.
        </Notice>
      ) : null}
      {saveStatus === "error" ? (
        <div className="mt-3 grid gap-2">
          <Notice kind="error" role="alert">
            {saveError ?? "This drill wasn't saved to your timeline. Check your connection and try again."}
          </Notice>
          {onRetrySave ? (
            <button type="button" onClick={onRetrySave} className={outlineButton}>
              Try saving again
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 grid gap-3">
        <button type="button" onClick={onTryAgain} className={primaryButton}>
          Try again
        </button>
        <Link href="/app/emergency" className={outlineButton}>
          Back to Emergency
        </Link>
      </div>
    </section>
  );
}
