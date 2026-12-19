"use client";

import * as React from "react";
import Link from "next/link";
import { Phone } from "lucide-react";
import { Tag } from "@/components/ui/tag";
import type { FirstAidGuide } from "@/lib/guides";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)]`;
const emergencyButton = `${bigButton} bg-[var(--emergency)] text-[var(--emergency-foreground)]`;

export function FirstAidGuideView({
  guide,
  localNumber,
  warnings,
  sample = false,
}: {
  guide: FirstAidGuide;
  localNumber: string;
  warnings: readonly string[];
  sample?: boolean;
}) {
  const [index, setIndex] = React.useState(0);
  const last = guide.steps.length - 1;

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      <Link
        href="/app/guides/first-aid"
        className="inline-flex min-h-11 items-center self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        First-aid guides
      </Link>

      <section
        aria-labelledby="guideTitle"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
              First-aid guide
            </p>
            <h2 id="guideTitle" className="mt-1 text-[length:var(--t-section)]">
              {guide.title}
            </h2>
          </div>
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
        </div>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          {guide.summary}
        </p>

        <p className="mt-5 text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
          Step <span className="num">{index + 1}</span> of{" "}
          <span className="num">{guide.steps.length}</span>
        </p>

        {warnings.length > 0 ? (
          <div className="mt-3 grid gap-2">
            {warnings.map((warning) => (
              <p
                key={warning}
                className="rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]"
              >
                {warning}
              </p>
            ))}
          </div>
        ) : null}

        <p className="mt-4 text-[length:var(--t-section)] leading-[1.35] font-bold">
          {guide.steps[index]}
        </p>

        <div className="mt-6 grid gap-3">
          <a href={`tel:${localNumber}`} className={emergencyButton}>
            <Phone aria-hidden="true" className="size-5" />
            Call {localNumber}
          </a>
          <div className="grid grid-cols-2 gap-3">
            {index > 0 ? (
              <button
                type="button"
                onClick={() => setIndex((value) => Math.max(0, value - 1))}
                className={outlineButton}
              >
                Back
              </button>
            ) : (
              <Link href="/app/guides/first-aid" className={outlineButton}>
                Back
              </Link>
            )}
            {index < last ? (
              <button
                type="button"
                onClick={() => setIndex((value) => Math.min(last, value + 1))}
                className={primaryButton}
              >
                Next
              </button>
            ) : (
              <Link href="/app/guides/first-aid" className={primaryButton}>
                Done
              </Link>
            )}
          </div>
        </div>
      </section>

      <div
        aria-hidden="true"
        className="flex items-center justify-center gap-1.5"
      >
        {guide.steps.map((_, step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 rounded-full",
              step === index ? "w-6 bg-[var(--primary)]" : "w-1.5 bg-[var(--border)]",
            )}
          />
        ))}
      </div>
    </div>
  );
}
