"use client";

import { PRACTICE_BAND_TEXT, PRACTICE_CASE } from "@/engine/practice";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

export function PracticeBand({
  onThisIsReal,
  stickyTopClass = "top-0",
}: {
  onThisIsReal: () => void;
  stickyTopClass?: string;
}) {
  return (
    <div
      className={cn(
        "sticky z-[75] flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-btn)] bg-[var(--text)] px-3 py-2.5 text-[var(--on-dark)]",
        stickyTopClass,
      )}
    >
      <div className="min-w-0">
        <p className="font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-[1.25] font-extrabold">
          {PRACTICE_BAND_TEXT}
        </p>
        <p className="mt-0.5 text-[length:var(--t-small)] leading-[1.3] font-bold text-[var(--on-dark-muted)]">
          {PRACTICE_CASE.line}. Invented case.
        </p>
      </div>
      <button
        type="button"
        onClick={onThisIsReal}
        className={`flex min-h-16 shrink-0 items-center justify-center rounded-[var(--r-btn)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`}
      >
        This is real
      </button>
    </div>
  );
}
