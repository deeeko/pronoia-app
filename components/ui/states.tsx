import * as React from "react";
import { cn } from "@/lib/utils";

/* States every screen needs (UI-BRIEF 1.4): empty, loading, error, offline. */

export function EmptyState({
  title,
  line,
  action,
  className,
}: {
  title?: string;
  line: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid justify-items-start gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5",
        className,
      )}
    >
      {title ? <h3 className="text-[length:var(--t-card)]">{title}</h3> : null}
      <p className="text-[var(--muted-foreground)]">{line}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

/* Loading: an outline of what is coming, answered within 0.4 seconds. */
export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid gap-3">
      <span className="sr-only">{label}</span>
      <div className="h-6 w-2/3 animate-pulse rounded-[var(--r-btn)] bg-[var(--border)]" />
      <div className="h-4 w-full animate-pulse rounded-[var(--r-btn)] bg-[var(--border)]" />
      <div className="h-4 w-5/6 animate-pulse rounded-[var(--r-btn)] bg-[var(--border)]" />
      <div className="h-12 w-full animate-pulse rounded-[var(--r-btn)] bg-[var(--border)]" />
    </div>
  );
}

/* Error: in words, with what to do. Red is the icon only, never the text. */
export function ErrorState({
  title = "Something went wrong",
  what,
  todo,
  action,
}: {
  title?: string;
  what: string;
  todo: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="grid gap-2 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div className="flex items-start gap-2.5">
        <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-1 size-5 shrink-0">
          <circle cx="10" cy="10" r="9" fill="var(--destructive)" />
          <path d="M10 5v6M10 14v.5" stroke="var(--emergency-foreground)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div>
          <h3 className="text-[length:var(--t-card)]">{title}</h3>
          <p className="mt-1 text-[var(--muted-foreground)]">{what}</p>
          <p className="mt-1 font-bold">{todo}</p>
        </div>
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
