"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  GUIDE_OPENED_STORAGE_KEY,
  SHORT_LOOK_DISMISSED_STORAGE_KEY,
} from "@/lib/guides";

export function ShortLookCard() {
  const [show, setShow] = React.useState(false);

  React.useEffect(() => {
    try {
      const opened = window.localStorage.getItem(GUIDE_OPENED_STORAGE_KEY) === "1";
      const dismissed =
        window.localStorage.getItem(SHORT_LOOK_DISMISSED_STORAGE_KEY) === "1";
      setShow(!opened && !dismissed);
    } catch {
      setShow(false);
    }
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(SHORT_LOOK_DISMISSED_STORAGE_KEY, "1");
    } catch {
      // Storage blocked: hide for this visit.
    }
    setShow(false);
  };

  return (
    <section
      aria-labelledby="shortLookH"
      className="mb-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 lg:mb-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="shortLookH"
            className="font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-[1.2] font-extrabold"
          >
            Take a short look round
          </h2>
          <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            See how your card, the quick log and first aid work. It takes a minute.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] px-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Dismiss
        </button>
      </div>
      <Link
        href="/app/guides"
        className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-3.5 py-2.5 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Open the guides
        <ArrowRight aria-hidden="true" className="size-5" />
      </Link>
    </section>
  );
}
