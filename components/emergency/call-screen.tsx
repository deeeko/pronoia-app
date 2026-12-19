"use client";

import { Ambulance, Flame, Phone, Shield } from "lucide-react";
import type { RegionPack } from "@/lib/regions";
import { PracticeBand } from "./practice-band";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const callButton =
  "flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] bg-[var(--surface)] px-6 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]";
const smallCallButton =
  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-[var(--r-btn)] border border-[color-mix(in_srgb,var(--surface)_45%,transparent)] bg-[color-mix(in_srgb,var(--surface)_12%,transparent)] px-2 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-tight font-extrabold text-[var(--emergency-foreground)]";

export function CallScreen({
  pack,
  practice = false,
  onThisIsReal,
  onBack,
  onNext,
  onExit,
}: {
  pack: RegionPack;
  practice?: boolean;
  onThisIsReal?: () => void;
  onBack: () => void;
  onNext: () => void;
  onExit?: () => void;
}) {
  const numbers = [
    { label: "Ambulance", number: pack.numbers.ambulance, Icon: Ambulance },
    { label: "Police", number: pack.numbers.police, Icon: Shield },
    { label: "Fire", number: pack.numbers.fire, Icon: Flame },
  ];

  return (
    <div className="fixed inset-0 z-[60] bg-[var(--emergency)] text-[var(--emergency-foreground)]">
      <div className="mx-auto flex h-full w-full max-w-[640px] flex-col overflow-y-auto px-4 pt-4 pb-[calc(164px+env(safe-area-inset-bottom))] lg:pb-28">
        {practice ? (
          <div className="mb-4">
            <PracticeBand onThisIsReal={onThisIsReal ?? (() => {})} />
          </div>
        ) : null}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[length:var(--t-section)]">Call for help</h2>
            <p className="mt-1 text-[length:var(--t-small)] font-bold">Put the call on speaker.</p>
          </div>
          {onExit ? (
            <button
              type="button"
              onClick={onExit}
              className={`inline-flex min-h-16 shrink-0 items-center justify-center rounded-[var(--r-btn)] border border-[color-mix(in_srgb,var(--emergency-foreground)_55%,transparent)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--emergency-foreground)] underline underline-offset-4 ${focusRing}`}
            >
              Exit
            </button>
          ) : null}
        </div>
        <p className="mt-6 font-[family-name:var(--fm)] text-[length:var(--t-display)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
          {pack.numbers.main}
        </p>
        {practice ? (
          <button type="button" className={`mt-6 ${callButton} ${focusRing}`}>
            <Phone aria-hidden="true" className="size-6" />
            This would call {pack.numbers.main}
          </button>
        ) : (
          <a
            className={`mt-6 ${callButton} ${focusRing}`}
            href={`tel:${pack.numbers.main}`}
          >
            <Phone aria-hidden="true" className="size-6" />
            Call {pack.numbers.main}
          </a>
        )}
        {practice ? (
          <p className="mt-2 text-[length:var(--t-small)] font-bold">
            Nothing is dialled in practice.
          </p>
        ) : null}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {numbers.map(({ label, number, Icon }) =>
            practice ? (
              <button key={label} type="button" className={`${smallCallButton} ${focusRing}`}>
                <Icon aria-hidden="true" className="size-5" />
                {label}
                <span className="num text-[length:var(--base)] font-medium">
                  This would call {number}
                </span>
              </button>
            ) : (
              <a
                key={label}
                href={`tel:${number}`}
                className={`${smallCallButton} ${focusRing}`}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
                <span className="num text-[length:var(--base)] font-medium">{number}</span>
              </a>
            ),
          )}
        </div>

        <p className="mt-4 text-[length:var(--t-small)] font-bold">
          Pronoia goes quiet during the call.
        </p>

        <div className="mt-auto grid gap-3">
          <button
            type="button"
            onClick={onNext}
            className={`flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`}
          >
            Next: tell the call-taker
          </button>
          <button
            type="button"
            onClick={onBack}
            className={`flex min-h-16 w-full items-center justify-center px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--emergency-foreground)] underline underline-offset-4 ${focusRing}`}
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
