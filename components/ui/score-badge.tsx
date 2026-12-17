import * as React from "react";
import { cn } from "@/lib/utils";

/*
 * Score badges: one shape for every score, always with the range
 * (UI-BRIEF 1.4), for example "33.0 ± 3.2 years".
 */
export function ScoreBadge({
  label,
  value,
  range,
  unit = "years",
  className,
}: {
  label: string;
  value: string;
  range: string;
  unit?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3",
        className,
      )}
    >
      <div className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">{label}</div>
      <div className="mt-1 font-[family-name:var(--fm)] text-[length:var(--t-section)] leading-tight font-medium [font-feature-settings:'tnum'_1] tabular-nums">
        {value} <span className="text-[length:var(--base)]">± {range} {unit}</span>
      </div>
    </div>
  );
}
