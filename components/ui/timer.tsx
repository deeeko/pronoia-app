import * as React from "react";
import { cn } from "@/lib/utils";

/* Countdown and timers (UI-BRIEF 1.4): DM Mono, large, with the time in words
   for screen readers. Nothing moves here; the caller ticks the value. */
export function formatTimeWords(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  const parts: string[] = [];
  if (m > 0) parts.push(`${m} minute${m === 1 ? "" : "s"}`);
  if (r > 0 || m === 0) parts.push(`${r} second${r === 1 ? "" : "s"}`);
  return parts.join(" ");
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function Timer({
  seconds,
  label,
  size = "md",
  className,
}: {
  seconds: number;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "text-[length:var(--t-card)]",
    md: "text-[length:var(--t-title)]",
    lg: "text-[length:var(--t-display)]",
  } as const;
  return (
    <div className={cn("inline-flex flex-col", className)}>
      {label ? (
        <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
          {label}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        className={cn(
          "font-[family-name:var(--fm)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums",
          sizes[size],
        )}
      >
        {formatClock(seconds)}
      </span>
      <span className="sr-only">{formatTimeWords(seconds)}</span>
    </div>
  );
}
