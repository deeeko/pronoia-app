"use client";

import { Phone } from "lucide-react";
import type { RegionPack } from "@/lib/regions";
import {
  crisisDangerLine,
  crisisNotMeLabel,
  type WhoIsHurt,
} from "@/engine/wording";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

export function CrisisScreen({
  pack,
  who,
  practice = false,
  onNotMe,
  onBack,
}: {
  pack: RegionPack;
  who: WhoIsHurt;
  practice?: boolean;
  onNotMe: () => void;
  onBack: () => void;
}) {
  const lines = pack.crisis ?? [];
  const callClass = `flex min-h-16 flex-col justify-center rounded-[var(--r-btn)] bg-[var(--surface)] px-4 py-3 text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
  const mainCallClass = `mt-4 flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;

  return (
    <section
      aria-labelledby="crisisHeading"
      className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] bg-[var(--text)] p-5 text-[var(--on-dark)] sm:p-6"
    >
      <p className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--on-dark-muted)]">
        You are not alone
      </p>
      <h2 id="crisisHeading" className="mt-1 text-[length:var(--t-section)]">
        Help is here now.
      </h2>
      <p className="mt-3">
        It is okay to ask for help. You do not have to go through this alone.
      </p>

      {lines.length > 0 ? (
        <div className="mt-4 grid gap-3">
          {lines.map((line) =>
            practice ? (
              <button
                key={`${line.name}-${line.number}`}
                type="button"
                className={callClass}
              >
                <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
                  {line.name}
                </span>
                <span className="num font-[family-name:var(--fm)] text-[length:var(--t-card)] font-medium">
                  This would call {line.number}
                </span>
              </button>
            ) : (
              <a
                key={`${line.name}-${line.number}`}
                href={`tel:${line.number.replace(/\s+/g, "")}`}
                className={callClass}
              >
                <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
                  {line.name}
                </span>
                <span className="num font-[family-name:var(--fm)] text-[length:var(--t-card)] font-medium">
                  {line.number}
                </span>
              </a>
            ),
          )}
        </div>
      ) : (
        <p className="mt-4 rounded-[var(--r-btn)] bg-[color-mix(in_srgb,var(--on-dark)_12%,transparent)] px-4 py-3 font-bold">
          No local crisis line is saved for {pack.country}. Call the local emergency number{" "}
          {pack.numbers.main} now.
        </p>
      )}

      {practice ? (
        <button type="button" className={mainCallClass}>
          <Phone aria-hidden="true" className="size-5" />
          This would call {pack.numbers.main}
        </button>
      ) : (
        <a href={`tel:${pack.numbers.main}`} className={mainCallClass}>
          <Phone aria-hidden="true" className="size-5" />
          Call {pack.numbers.main}
        </a>
      )}

      <p className="mt-4 font-bold">{crisisDangerLine(who, pack.numbers.main)}</p>
      {practice ? (
        <p className="mt-2 text-[length:var(--t-small)] font-bold">
          Nothing is dialled in practice.
        </p>
      ) : null}

      <div className="mt-4 grid gap-3">
        <button
          type="button"
          onClick={onNotMe}
          className={`flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--on-dark)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--on-dark)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`}
        >
          {crisisNotMeLabel(who)}
        </button>
        <button
          type="button"
          onClick={onBack}
          className={`flex min-h-16 w-full items-center justify-center px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--on-dark)] underline underline-offset-4 ${focusRing}`}
        >
          Back
        </button>
      </div>
    </section>
  );
}
