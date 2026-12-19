"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SaveStatus, type SaveState } from "@/components/join/save-status";
import { Switch } from "@/components/ui/switch";
import { Tag } from "@/components/ui/tag";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

const card =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5";

export function BackToSettings({
  href = "/app/settings",
  label = "Settings",
}: {
  href?: string;
  label?: string;
} = {}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center gap-1.5 self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] ${focusRing}`}
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      {label}
    </Link>
  );
}

export const settingsRow =
  "-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center justify-between gap-3 border-b border-[var(--border)] px-2 py-2.5 last:border-b-0";

export const settingsRowLink = `${settingsRow} rounded-[var(--r-btn)] hover:bg-[var(--muted)] ${focusRing}`;

export function SettingsCard({
  title,
  id,
  sample = false,
  status,
  children,
}: {
  title: string;
  id?: string;
  sample?: boolean;
  status?: SaveState;
  children: React.ReactNode;
}) {
  const headingId = id ? `${id}-heading` : `settings-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section id={id} className={`${card} scroll-mt-24`} aria-labelledby={headingId}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2
          id={headingId}
          className="font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-[1.2] font-extrabold"
        >
          {title}
        </h2>
        {sample ? (
          <Tag tone="plain" className="border border-[var(--border)]">
            Sample
          </Tag>
        ) : null}
      </div>
      {status ? <SaveStatus state={status} className="-mt-1 mb-1 justify-end" /> : null}
      {children}
    </section>
  );
}

export function SettingsLinkRow({
  id,
  href,
  label,
  value,
}: {
  id?: string;
  href: string;
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <Link id={id} href={href} className={`${settingsRowLink} scroll-mt-24`}>
      <span className="min-w-0 font-[family-name:var(--fb)] text-[var(--primary)]">{label}</span>
      <span className="flex shrink-0 items-center gap-1.5 text-right font-[family-name:var(--fb)] font-bold text-[var(--primary)]">
        {value ? <span className="text-[length:var(--t-small)] font-normal text-[var(--muted-foreground)]">{value}</span> : null}
        <ChevronRight aria-hidden="true" className="size-5 text-[var(--muted-foreground)]" />
      </span>
    </Link>
  );
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = React.useId();
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 border-b border-[var(--border)] py-2.5 last:border-b-0">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block font-[family-name:var(--fb)] text-[var(--primary)]">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
            {hint}
          </span>
        ) : null}
      </label>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        disabled={disabled}
      />
    </div>
  );
}

export function InlineSelect({
  id,
  label,
  value,
  onChange,
  disabled = false,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label
        htmlFor={id}
        className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)] disabled:opacity-60"
      >
        {children}
      </select>
    </div>
  );
}
