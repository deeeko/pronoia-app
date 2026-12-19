import * as React from "react";
import { cn } from "@/lib/utils";

/* "Not answered" is italic, muted and 600, the same everywhere (UI-BRIEF 1.4).
   A skipped essential never shows as a blank. */
export function NotAnswered({ className }: { className?: string }) {
  return (
    <span className={cn("font-semibold text-[var(--muted-foreground)] italic", className)}>
      Not answered
    </span>
  );
}

/* Rows as on the prototype phones: label in muted on the left, value in 700 on the right,
   a 1px border below. */
export function DataRow({
  label,
  children,
  className,
  mono,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  mono?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3 border-b border-[var(--border)] py-2.5",
        className,
      )}
    >
      <span className="shrink-0 font-[family-name:var(--fb)] text-[var(--muted-foreground)]">
        {label}
      </span>
      <span
        className={cn(
          "text-right font-[family-name:var(--fb)] font-bold text-[var(--primary)]",
          mono && "font-[family-name:var(--fm)] font-medium [font-feature-settings:'tnum'_1] tabular-nums",
        )}
      >
        {children}
      </span>
    </div>
  );
}
