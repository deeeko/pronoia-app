import * as React from "react";
import { cn } from "@/lib/utils";

export type UrgencyLevel = "dire" | "urgent" | "soon" | "self-care";

/* The four urgency levels, always the word plus one line of meaning (UI-BRIEF 1.4). */
export const URGENCY: Record<UrgencyLevel, { word: string; meaning: string }> = {
  dire: { word: "Dire", meaning: "Life may be at risk" },
  urgent: { word: "Urgent", meaning: "Needs a hospital now" },
  soon: { word: "Soon", meaning: "Needs a doctor within a day" },
  "self-care": { word: "Self-care", meaning: "Can be managed at home" },
};

const STYLES: Record<UrgencyLevel, string> = {
  dire: "bg-[var(--emergency)] text-[var(--emergency-foreground)] border-transparent",
  urgent: "bg-[var(--red-tint)] text-[var(--primary)] border-2 border-[var(--emergency)]",
  soon: "bg-[var(--surface)] text-[var(--primary)] border-2 border-[var(--text)]",
  "self-care": "bg-[var(--leaf-tint)] text-[var(--primary)] border-transparent",
};

export function UrgencyBadge({
  level,
  className,
  showMeaning = true,
}: {
  level: UrgencyLevel;
  className?: string;
  showMeaning?: boolean;
}) {
  const u = URGENCY[level];
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-[var(--r-btn)] px-3 py-2 font-[family-name:var(--fh)]",
        STYLES[level],
        className,
      )}
    >
      <span className="text-[length:var(--t-card)] text-[length:var(--t-card)] leading-none font-extrabold">
        {u.word}
      </span>
      {showMeaning ? (
        <span className="text-[length:var(--t-small)] leading-tight font-bold">{u.meaning}</span>
      ) : null}
    </span>
  );
}
