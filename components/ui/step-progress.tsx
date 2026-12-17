import * as React from "react";
import { cn } from "@/lib/utils";

/* Step progress (UI-BRIEF 1.4): "Step 3 of 8" in words, with the bar. */
export function StepProgress({
  step,
  total,
  label,
  className,
}: {
  step: number;
  total: number;
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (step / total) * 100));
  const text = label ?? `Step ${step} of ${total}`;
  return (
    <div className={cn("grid gap-2", className)}>
      <p className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">{text}</p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={text}
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
      >
        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
