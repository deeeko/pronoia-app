import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { BrandDefs } from "@/components/landing/brand-defs";
import { Wordmark } from "@/components/landing/wordmark";
import { cn } from "@/lib/utils";

/*
 * The joining shell (consent, profile steps 1–8 and "Your card is ready").
 * - Phones (below 1024): the top bar with the logo tile, "Step N of 8" and its bar
 *   (or the screen title), the red Emergency button, and a bottom action bar.
 * - Laptops: a dark teal panel with the wordmark, the lead line for this screen,
 *   the eight steps (done ones ticked in leaf, the current one highlighted, 4–7
 *   always "Later, from Record") and the note; the action bar sits under column 2.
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

const TOTAL = JOINING_STEPS.length;

export function JoinShell({
  title,
  lead,
  step,
  completed = [],
  localNumber,
  footer,
  wide = false,
  children,
}: {
  /** Step 8 puts the card preview beside the ticks on wide screens. */
  wide?: boolean;
  /** Shown in the top bar when there is no step (consent, card ready). */
  title: string;
  /** The lead line in the laptop panel, per screen. */
  lead: string;
  /** The current step (1–8). Leave empty on consent and "Your card is ready". */
  step?: number;
  /** Done steps. Steps 4–7 are never ticked here. */
  completed?: number[];
  localNumber: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const current = step ? JOINING_STEPS.find((s) => s.n === step) : undefined;
  const pct = step ? (step / TOTAL) * 100 : 0;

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
          <p className="max-w-[22ch] font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-[1.3] font-extrabold">
            {lead}
          </p>
          <ol className="mt-7 grid gap-0.5">
            {JOINING_STEPS.map((s) => {
              const isCurrent = step === s.n;
              const done = !s.later && completed.includes(s.n) && !isCurrent;
              return (
                <li
                  key={s.n}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex min-h-[52px] items-center gap-3.5 rounded-[var(--r-btn)] px-2.5 py-1.5 font-[family-name:var(--fh)] text-[length:var(--base)] leading-[1.2] font-extrabold",
                    s.later && "text-[var(--on-dark-muted)]",
                    isCurrent && "bg-[color-mix(in_srgb,var(--on-dark)_13%,transparent)]",
                  )}
                >
                  <span
                    className={cn(
                      "num flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--line-dark)] text-[length:var(--t-small)] font-medium",
                      done && "border-[var(--highlight)] bg-[var(--highlight)] text-[var(--highlight-foreground)]",
                      isCurrent && "border-[var(--on-dark)] bg-[var(--on-dark)] text-[var(--primary)]",
                    )}
                  >
                    {done ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : s.n}
                  </span>
                  <span className="min-w-0">
                    {s.label}
                    {done ? <span className="sr-only">, done</span> : null}
                    {s.later ? (
                      <small className="mt-0.5 block font-[family-name:var(--fb)] text-[length:var(--t-small)] font-normal text-[var(--on-dark-muted)]">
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
          <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] pt-[env(safe-area-inset-top)]">
            <div className="flex min-h-16 items-center gap-3 px-4 py-2.5 lg:gap-8 lg:px-10">
              <Link
                href="/app"
                aria-label="Pronoia, Home"
                className="flex size-11 shrink-0 items-center justify-center lg:hidden"
              >
                <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-8">
                  <use href="#logo" />
                </svg>
              </Link>

              {current ? (
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2 overflow-hidden text-[length:var(--t-small)] whitespace-nowrap">
                    <b className="shrink-0 font-[family-name:var(--fh)] font-extrabold">
                      Step <span className="num">{current.n}</span> of <span className="num">{TOTAL}</span>
                    </b>
                    <span className="truncate text-[var(--muted-foreground)] max-[400px]:hidden">
                      {current.label}
                    </span>
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Joining progress"
                    aria-valuemin={0}
                    aria-valuemax={TOTAL}
                    aria-valuenow={current.n}
                    aria-valuetext={`Step ${current.n} of ${TOTAL}, ${current.label}`}
                    className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
                  >
                    <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ) : (
                <p className="mr-auto min-w-0 flex-1 font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-tight font-extrabold max-[359px]:text-[17px]">
                  {title}
                </p>
              )}

              <Link
                href="/app/emergency"
                aria-label={`Emergency, local number ${localNumber}`}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--r-btn)] bg-[var(--emergency)] pr-1.5 pl-3.5 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold whitespace-nowrap text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Emergency
                <span className="num rounded-[6px] bg-[var(--emergency-pressed)] px-1.5 py-1 text-[13px] leading-none font-medium">
                  {localNumber}
                </span>
              </Link>
            </div>
          </header>

          <main id="main" className="flex-1 px-4 pt-6 pb-32 lg:px-10 lg:pt-10 lg:pb-10">
            <div className={cn("mx-auto w-full", wide ? "max-w-[960px]" : "max-w-[640px]")}>{children}</div>
          </main>

          {/* Action bar: fixed to the screen on phones; on laptops it sticks to
            the bottom of column 2 only, never under the dark panel. */}
          {footer ? (
            <div className="fixed inset-x-0 bottom-[var(--keyboard-inset)] z-40 border-t border-[var(--border)] bg-[var(--surface)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:sticky lg:inset-x-auto lg:bottom-auto lg:px-10 lg:py-4">
              <div className="mx-auto flex w-full max-w-[640px] gap-3">{footer}</div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

/* The heading and lead at the top of each joining screen. */
export function JoinHeading({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="grid gap-2.5">
      <h1 className="text-[length:var(--t-title)] leading-[1.1] [overflow-wrap:anywhere]">{title}</h1>
      <p className="text-[var(--muted-foreground)]">{lead}</p>
    </div>
  );
}
