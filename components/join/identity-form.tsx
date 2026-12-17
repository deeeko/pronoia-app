"use client";

import * as React from "react";
import type { SaveResult } from "@/app/join/actions";
import { checkDob, NAME_MAX, SEX_CHOICES, type SexValue } from "@/lib/identity";
import { cn } from "@/lib/utils";
import { ErrorText, SaveStatus, useSaveStatus } from "./save-status";

/*
 * Step 1, Who you are (DESIGN-SCREENS 2.2): the Google photo if there is one, the
 * full name (long names wrap, never cut off), date of birth as Day / Month / Year,
 * and sex at birth, which starts as "Not answered" and can be cleared back to it.
 * Every answer saves when it changes.
 */
export type IdentityInitial = {
  fullName: string;
  photoUrl: string | null;
  day: string;
  month: string;
  year: string;
  sex: SexValue;
};

export type IdentityActions = {
  saveFullName: (name: string) => Promise<SaveResult>;
  saveDateOfBirth: (day: string, month: string, year: string) => Promise<SaveResult>;
  saveSex: (value: string) => Promise<SaveResult>;
};

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";
const BOX =
  "w-full min-w-0 rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] text-[length:var(--base)] text-[var(--primary)] outline-none placeholder:text-[var(--muted-foreground)] focus-visible:border-2 focus-visible:border-[var(--text)] aria-invalid:border-2 aria-invalid:border-[var(--destructive)]";

function useDebounced(fn: () => void, ms: number) {
  const timer = React.useRef<number | undefined>(undefined);
  const fnRef = React.useRef(fn);
  fnRef.current = fn;
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  return React.useMemo(
    () => ({
      schedule: () => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => fnRef.current(), ms);
      },
      flush: () => {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        fnRef.current();
      },
    }),
    [ms],
  );
}

export function IdentityForm({ initial, actions }: { initial: IdentityInitial; actions: IdentityActions }) {
  const { state, run } = useSaveStatus();

  /* ---------- full name ---------- */
  const [name, setName] = React.useState(initial.fullName);
  const savedName = React.useRef(initial.fullName.trim());
  const nameRef = React.useRef<HTMLTextAreaElement>(null);

  const fitName = React.useCallback(() => {
    const el = nameRef.current;
    if (!el) return;
    el.style.height = "auto";
    // border-box: add the edges so the last line is never clipped.
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, []);
  React.useLayoutEffect(() => {
    fitName();
    window.addEventListener("resize", fitName);
    return () => window.removeEventListener("resize", fitName);
  }, [fitName]);

  const nameSave = useDebounced(() => {
    const value = (nameRef.current?.value ?? "").replace(/\s+/g, " ").trim();
    if (value === savedName.current) return;
    savedName.current = value;
    void run(() => actions.saveFullName(value));
  }, 800);

  /* ---------- date of birth ---------- */
  const [day, setDay] = React.useState(initial.day);
  const [month, setMonth] = React.useState(initial.month);
  const [year, setYear] = React.useState(initial.year);
  const [dobTouched, setDobTouched] = React.useState(false);
  const savedDob = React.useRef(checkDob(initial.day, initial.month, initial.year));
  const dobNow = React.useRef({ day, month, year });
  dobNow.current = { day, month, year };

  const dob = checkDob(day, month, year);
  const dobError =
    dob.kind === "invalid"
      ? dob.message
      : dobTouched && dob.kind === "partial"
        ? "Add the day, the month and the year."
        : null;

  const dobSave = useDebounced(() => {
    const { day: d, month: m, year: y } = dobNow.current;
    const r = checkDob(d, m, y);
    if (r.kind !== "ok" && r.kind !== "empty") return;
    const prev = savedDob.current;
    const same =
      (r.kind === "empty" && prev.kind === "empty") ||
      (r.kind === "ok" && prev.kind === "ok" && r.iso === prev.iso);
    if (same) return;
    savedDob.current = r;
    void run(() => actions.saveDateOfBirth(d, m, y));
  }, 600);

  const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

  const onDobBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDobTouched(true);
    if (day.length === 1) setDay(`0${day}`);
    if (month.length === 1) setMonth(`0${month}`);
    dobSave.flush();
  };

  /* ---------- sex at birth ---------- */
  const [sex, setSex] = React.useState<SexValue>(initial.sex);
  const chooseSex = (value: SexValue) => {
    setSex(value);
    void run(() => actions.saveSex(value));
  };

  const sexLabel = SEX_CHOICES.find((c) => c.value === sex)?.label;

  return (
    <div className="mt-7 grid gap-[22px]">
      {initial.photoUrl ? (
        <div className="flex items-center gap-4">
          {/* The Google account photo; nothing is uploaded or stored by Pronoia. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={initial.photoUrl}
            alt=""
            width={72}
            height={72}
            referrerPolicy="no-referrer"
            className="size-[72px] shrink-0 rounded-full bg-[var(--sea-tint)] object-cover"
          />
          <p className={HINT}>Your Google photo. It helps a responder know it is you.</p>
        </div>
      ) : null}

      <div className="grid gap-1.5">
        <label htmlFor="fullName" className={LABEL}>
          Full name
        </label>
        <textarea
          id="fullName"
          ref={nameRef}
          rows={1}
          value={name}
          maxLength={NAME_MAX}
          autoComplete="name"
          autoCapitalize="words"
          spellCheck={false}
          aria-describedby="fullNameHint"
          onChange={(e) => {
            setName(e.target.value.replace(/[\r\n]+/g, " "));
            fitName();
            nameSave.schedule();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          onFocus={() => requestAnimationFrame(fitName)}
          onBlur={() => {
            requestAnimationFrame(fitName);
            nameSave.flush();
          }}
          className={cn(BOX, "block min-h-[52px] resize-none overflow-hidden px-3.5 py-[13px] leading-[1.4] break-words")}
        />
        <p id="fullNameHint" className={HINT}>
          As it appears on your ID, so a hospital can find you.
        </p>
      </div>

      <div className="grid gap-1.5">
        <span id="dobLabel" className={LABEL}>
          Date of birth
        </span>
        <div
          role="group"
          aria-labelledby="dobLabel"
          aria-describedby={dobError ? "dobError" : undefined}
          onBlur={onDobBlur}
          className="grid grid-cols-[1fr_1.3fr_1.2fr] gap-2.5"
        >
          {(
            [
              { key: "day", label: "Day", value: day, set: setDay, max: 2, ph: "DD" },
              { key: "month", label: "Month", value: month, set: setMonth, max: 2, ph: "MM" },
              { key: "year", label: "Year", value: year, set: setYear, max: 4, ph: "YYYY" },
            ] as const
          ).map((f) => (
            <div key={f.key} className="min-w-0">
              <input
                id={`dob-${f.key}`}
                aria-label={f.label}
                inputMode="numeric"
                autoComplete={f.key === "day" ? "bday-day" : f.key === "month" ? "bday-month" : "bday-year"}
                placeholder={f.ph}
                value={f.value}
                maxLength={f.max}
                aria-invalid={dobError ? true : undefined}
                onChange={(e) => {
                  f.set(digits(e.target.value, f.max));
                  dobSave.schedule();
                }}
                className={cn(BOX, "num h-[52px] px-2 text-center")}
              />
              <small className="mt-1 block text-center text-[12px] text-[var(--muted-foreground)]" aria-hidden="true">
                {f.label}
              </small>
            </div>
          ))}
        </div>
        {dobError ? (
          <p className="text-[length:var(--t-small)]">
            <ErrorText id="dobError">{dobError}</ErrorText>
          </p>
        ) : null}
      </div>

      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span id="sexLabel" className={LABEL}>
            Sex at birth
          </span>
          {sex === "not_answered" ? (
            <span className="text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)] italic">
              Not answered
            </span>
          ) : (
            <span className="sr-only">Answered: {sexLabel}</span>
          )}
        </div>
        <div role="group" aria-labelledby="sexLabel" aria-describedby="sexHint" className="flex flex-wrap gap-2">
          {SEX_CHOICES.map((c) => {
            const on = sex === c.value;
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={on}
                onClick={() => chooseSex(on ? "not_answered" : c.value)}
                className={cn(
                  "inline-flex min-h-12 items-center rounded-[var(--r-btn)] border-[1.5px] px-[18px] font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold transition-transform active:scale-[0.97]",
                  on
                    ? "border-[var(--text)] bg-[var(--text)] text-[var(--surface)]"
                    : "border-[var(--input)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--muted)]",
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <p id="sexHint" className={HINT}>
          Used only for the medical formulas, such as normal ranges.
        </p>
        {sex !== "not_answered" ? (
          <button
            type="button"
            onClick={() => chooseSex("not_answered")}
            className="inline-flex min-h-11 items-center justify-self-start font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4"
          >
            Clear this answer
          </button>
        ) : null}
      </div>

      <SaveStatus state={state} />
    </div>
  );
}
