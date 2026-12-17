import * as React from "react";
import { cn } from "@/lib/utils";

/* Tags: small Nunito 800 on sea-tint (Record) or leaf-tint (Daily). */
export function Tag({
  tone = "record",
  className,
  children,
}: {
  tone?: "record" | "daily" | "emergency" | "plain";
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    record: "bg-[var(--sea-tint)] text-[var(--primary)]",
    daily: "bg-[var(--leaf-tint)] text-[var(--primary)]",
    emergency: "bg-[var(--emergency)] text-[var(--emergency-foreground)]",
    plain: "bg-[var(--surface)] text-[var(--primary)]",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[var(--r-btn)] px-2 py-1.5 font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-none font-extrabold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* Tiles (UI-BRIEF 1.4): square-ish, 8px corners, an icon and a word, at least 88 by 88 in emergency. */
export function Tile({
  icon,
  label,
  selected,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: React.ReactNode;
  label: string;
  selected?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex min-h-[88px] min-w-[88px] flex-col items-center justify-center gap-2 rounded-[var(--r-btn)] border-[1.5px] border-[var(--border)] bg-[var(--surface)] px-3 py-4 text-center font-[family-name:var(--fh)] text-[length:var(--base)] leading-tight font-extrabold text-[var(--primary)] transition-[background-color,border-color,transform] duration-200 ease-[var(--ease)] hover:-translate-y-0.5 hover:border-[var(--text)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        selected && "border-2 border-[var(--text)] bg-[var(--sea-tint)]",
        className,
      )}
      {...props}
    >
      {icon ? <span aria-hidden="true" className="[&_svg]:size-7">{icon}</span> : null}
      {label}
    </button>
  );
}
