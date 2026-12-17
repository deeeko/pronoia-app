import * as React from "react";
import { cn } from "@/lib/utils";

/*
 * Notices (UI-BRIEF 1.1 and 1.4): a quiet line or card in the flow of the page,
 * never a banner that looks like an advert.
 * - saved: leaf-tint fill with --text
 * - warning: leaf-tint fill with a 4px --text rule on the left
 * - error: message in --text, bold, with a red icon (red is never text on the page)
 * - offline: --text band with bg text
 */
type NoticeKind = "info" | "saved" | "warning" | "error" | "offline";

const STYLES: Record<NoticeKind, string> = {
  info: "border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)]",
  saved: "bg-[var(--leaf-tint)] text-[var(--primary)]",
  warning: "border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] text-[var(--primary)]",
  error: "border border-[var(--border)] bg-[var(--surface)] font-bold text-[var(--primary)]",
  offline: "bg-[var(--text)] text-[var(--bg)]",
};

export function Notice({
  kind = "info",
  title,
  children,
  className,
  role,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { kind?: NoticeKind; title?: string }) {
  return (
    <div
      role={role ?? (kind === "error" ? "alert" : undefined)}
      className={cn(
        "flex items-start gap-2.5 rounded-[var(--r-btn)] px-4 py-3 text-[length:var(--t-small)] leading-snug",
        STYLES[kind],
        className,
      )}
      {...rest}
    >
      {kind === "error" ? (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-4 shrink-0">
          <circle cx="10" cy="10" r="9" fill="var(--destructive)" />
          <path d="M10 5v6M10 14v.5" stroke="var(--emergency-foreground)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : null}
      <div className="min-w-0">
        {title ? <b className="font-[family-name:var(--fh)] font-extrabold">{title} </b> : null}
        {children}
      </div>
    </div>
  );
}
