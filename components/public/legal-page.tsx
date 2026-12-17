import * as React from "react";
import { PublicShell } from "./public-shell";

export const LAST_UPDATED = "16 December 2026";

/* A public legal page in plain words: a title, the last-updated date at the
   top, and short sections with readable measure. */
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <PublicShell>
      <article className="mx-auto max-w-[680px] pt-4 sm:pt-8">
        <h1 className="text-[length:var(--t-title)]">{title}</h1>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Last updated: <span className="font-[family-name:var(--fm)]">{LAST_UPDATED}</span>
        </p>
        <div className="legal-prose mt-8 grid gap-7">{children}</div>
      </article>
    </PublicShell>
  );
}

export function LegalSection({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <h2 className="text-[length:var(--t-section)]">{heading}</h2>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid gap-2.5">
      {items.map((item, i) => (
        <li key={i} className="relative pl-5">
          <span
            aria-hidden="true"
            className="absolute top-[0.62em] left-0 size-2 rounded-[2px] bg-[var(--health)]"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}
