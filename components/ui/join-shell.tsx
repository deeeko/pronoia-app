import * as React from "react";
import Link from "next/link";
import { BrandDefs } from "@/components/landing/brand-defs";
import { Wordmark } from "@/components/landing/wordmark";
import { cn } from "@/lib/utils";

/*
 * The joining shell (consent and profile steps 1–8): on phones the app's top
 * bar with the red Emergency button and a bottom action bar; on laptops a dark
 * teal panel with the wordmark, the lead line, the eight steps and the note.
 * Reused by every joining step.
 */
export type JoinStep = { n: number; label: string; later?: boolean };

export const JOINING_STEPS: JoinStep[] = [
  { n: 1, label: "Who you are" },
  { n: 2, label: "Your body" },
  { n: 3, label: "Emergency essentials" },
  { n: 4, label: "Health history", later: true },
  { n: 5, label: "Lifestyle", later: true },
  { n: 6, label: "Your people", later: true },
  { n: 7, label: "Your wishes", later: true },
  { n: 8, label: "What a stranger sees" },
];

export function JoinShell({
  title,
  step,
  completed = [],
  localNumber = "112",
  footer,
  children,
}: {
  title: string;
  /** The current step (1–8). Leave empty on the consent screen. */
  step?: number;
  completed?: number[];
  localNumber?: string;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Kept outside the grid so they never take a column. */}
      <BrandDefs />
      <a className="skip" href="#main">
        Skip to the content
      </a>

      <div className="min-h-svh bg-[var(--bg)] text-[var(--primary)] lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        {/* Laptop panel: column 1, full screen height, sticky */}
        <aside
          className="dark hidden text-[var(--on-dark)] lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:overflow-auto lg:px-7 lg:pt-7 lg:pb-6"
          style={{ background: "var(--band)" }}
          aria-label="Joining steps"
        >
          <Link href="/app" className="block pb-5" aria-label="Pronoia, Home">
            <Wordmark tone="light" overlap={0.13} className="block w-[170px]" />
          </Link>
          <p className="max-w-[22ch] font-[var(--fh)] text-[length:var(--t-card)] leading-[1.3] font-extrabold">
            Two minutes now. The rest whenever you like.
          </p>
          <ol className="mt-7 grid gap-0.5">
            {JOINING_STEPS.map((s) => {
              const current = step === s.n;
              const done = completed.includes(s.n);
              return (
                <li
                  key={s.n}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex min-h-[52px] items-center gap-3.5 rounded-[var(--r-btn)] px-2.5 py-1.5 font-[var(--fh)] text-[length:var(--base)] leading-[1.2] font-extrabold",
                    s.later && "text-[var(--on-dark-muted)]",
                    current &&
                      "bg-[color-mix(in_srgb,var(--on-dark)_13%,transparent)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--line-dark)] font-[var(--fm)] text-[length:var(--t-small)] font-medium",
                      done &&
                        "border-[var(--highlight)] bg-[var(--highlight)] text-[var(--primary)]",
                      current &&
                        "border-[var(--on-dark)] bg-[var(--on-dark)] text-[var(--primary)]",
                    )}
                  >
                    {s.n}
                  </span>
                  <span className="min-w-0">
                    {s.label}
                    {s.later ? (
                      <small className="mt-0.5 block font-[var(--fb)] text-[length:var(--t-small)] font-normal text-[var(--on-dark-muted)]">
                        Later, from Record
                      </small>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-auto border-t border-[var(--line-dark)] pt-4 text-[length:var(--t-small)] text-[var(--on-dark-muted)]">
            Only steps 1, 2, 3 and 8 are needed to start.
          </p>
        </aside>

        {/* Content column: column 2 on laptops */}
        <div className="flex min-h-svh min-w-0 flex-col">
          <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)]">
            <div className="flex min-h-16 items-center gap-3 px-4 py-2.5 lg:px-10">
              <Link
                href="/app"
                aria-label="Pronoia, Home"
                className="flex size-11 shrink-0 items-center justify-center lg:hidden"
              >
                <svg
                  viewBox="0 0 1024 1024"
                  aria-hidden="true"
                  className="size-8"
                >
                  <use href="#logo" />
                </svg>
              </Link>
              <p className="mr-auto min-w-0 font-[var(--fh)] text-[length:var(--t-card)] leading-tight font-extrabold [overflow-wrap:anywhere]">
                {title}
              </p>
              <Link
                href="/app/emergency"
                aria-label={`Emergency, local number ${localNumber}`}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--r-btn)] bg-[var(--emergency)] pr-1.5 pl-3.5 font-[var(--fh)] text-[length:var(--t-small)] font-extrabold whitespace-nowrap text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Emergency
                <span className="rounded-[6px] bg-[var(--emergency-pressed)] px-1.5 py-1 font-[var(--fm)] text-[13px] leading-none font-medium [font-feature-settings:'tnum'_1,'zero'_1]">
                  {localNumber}
                </span>
              </Link>
            </div>
          </header>

          <main
            id="main"
            className="flex-1 px-4 pt-6 pb-32 lg:px-10 lg:pt-10 lg:pb-10"
          >
            <div className="mx-auto w-full max-w-[640px]">{children}</div>
          </main>

          {/* Action bar: fixed to the screen on phones; on laptops it sticks to
            the bottom of column 2 only, never under the dark panel. */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:sticky lg:inset-x-auto lg:px-10 lg:py-4">
            <div className="mx-auto flex w-full max-w-[640px] gap-3">
              {footer}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
