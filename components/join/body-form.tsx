"use client";

import * as React from "react";
import type { SaveResult } from "@/app/join/actions";
import { computeBmi, computeWaistToHeight, type BodyResult } from "@/engine/body";
import {
  cleanDecimalInput,
  formatTrim,
  HEIGHT_UNITS,
  heightTexts,
  parseHeight,
  parseWaist,
  parseWeight,
  waistText,
  waistUnit,
  WEIGHT_UNITS,
  weightText,
  type BodyPatch,
  type HeightTexts,
  type HeightUnit,
  type InitialBody,
  type WeightUnit,
} from "@/lib/body";
import { cn } from "@/lib/utils";
import { ErrorText, SaveStatus, useSaveStatus } from "./save-status";

/*
 * Step 2, Your body (DESIGN-SCREENS 2.3): height, weight and optional waist,
 * each with a unit picker defaulting to the home country's units. Values are
 * stored in metric; switching a unit converts only what is shown and never
 * re-saves the measurement. Body-mass index and waist-to-height ratio appear
 * only when the values they need are filled in.
 */
export type BodyActions = {
  saveBody: (patch: BodyPatch) => Promise<SaveResult>;
};

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";
const FIELD_BOX =
  "flex h-[52px] items-center overflow-hidden rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] focus-within:border-2 focus-within:border-[var(--text)]";
const FIELD_ERROR = "border-2 border-[var(--destructive)] focus-within:border-[var(--destructive)]";
const INPUT =
  "h-full min-w-0 flex-1 bg-transparent px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none placeholder:text-[var(--muted-foreground)]";
/* One width for all three pickers so they line up down the screen. */
const SELECT =
  "h-full w-[112px] shrink-0 cursor-pointer appearance-none border-0 border-l-[1.5px] border-[var(--border)] bg-[var(--bg)] pr-8 pl-3.5 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] outline-none focus-visible:bg-[var(--muted)]";
const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23004E64' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";
const SELECT_STYLE: React.CSSProperties = {
  backgroundImage: CHEVRON,
  backgroundRepeat: "no-repeat",
  backgroundSize: "16px",
  backgroundPosition: "right 12px center",
};

type Canon = { heightCm: number | null; weightKg: number | null; waistCm: number | null };

export function BodyForm({ initial, actions }: { initial: InitialBody; actions: BodyActions }) {
  const { state, run } = useSaveStatus();

  const [heightUnit, setHeightUnit] = React.useState<HeightUnit>(initial.heightUnit);
  const [weightUnit, setWeightUnit] = React.useState<WeightUnit>(initial.weightUnit);
  const [canon, setCanon] = React.useState<Canon>({
    heightCm: initial.heightCm,
    weightKg: initial.weightKg,
    waistCm: initial.waistCm,
  });
  const [hText, setHText] = React.useState<HeightTexts>(() => heightTexts(initial.heightCm, initial.heightUnit));
  const [wText, setWText] = React.useState(() => weightText(initial.weightKg, initial.weightUnit));
  const [waistTxt, setWaistTxt] = React.useState(() => waistText(initial.waistCm, initial.heightUnit));
  /* false while a field holds text that is not a valid value (partial or out of range). */
  const [heightOk, setHeightOk] = React.useState(true);
  const [weightOk, setWeightOk] = React.useState(true);
  const [waistOk, setWaistOk] = React.useState(true);
  const [touched, setTouched] = React.useState({ height: false, weight: false, waist: false });
  const [showWorking, setShowWorking] = React.useState(false);

  const canonRef = React.useRef(canon);
  canonRef.current = canon;
  /* The units the database row holds, so a chosen unit is saved with the first value. */
  const unitsSaved = React.useRef({
    heightUnit: initial.storedHeightUnit,
    weightUnit: initial.storedWeightUnit,
  });

  const heightParsed = parseHeight(heightUnit, hText);
  const weightParsed = parseWeight(weightUnit, wText);
  const waistParsed = parseWaist(heightUnit, waistTxt);

  const bmi = computeBmi({
    heightCm: heightOk ? canon.heightCm : null,
    weightKg: weightOk ? canon.weightKg : null,
  });
  const whtr = computeWaistToHeight({
    heightCm: heightOk ? canon.heightCm : null,
    waistCm: waistOk ? canon.waistCm : null,
  });

  const heightError = touched.height && heightParsed.kind === "partial" ? heightParsed.message : null;
  const weightError = touched.weight && weightParsed.kind === "partial" ? weightParsed.message : null;
  const waistError = touched.waist && waistParsed.kind === "partial" ? waistParsed.message : null;

  /* Save one measurement. A unit chosen in this session travels with the first value. */
  const commit = React.useCallback(
    (key: keyof Canon, value: number | null, h: HeightUnit, w: WeightUnit) => {
      if (canonRef.current[key] === value) return;
      const next = { ...canonRef.current, [key]: value };
      canonRef.current = next;
      setCanon(next);
      const patch: BodyPatch = { [key]: value };
      if (unitsSaved.current.heightUnit !== h) patch.heightUnit = h;
      if (unitsSaved.current.weightUnit !== w) patch.weightUnit = w;
      const sent = { heightUnit: h, weightUnit: w };
      void run(() => actions.saveBody(patch)).then((res) => {
        if (res.ok) unitsSaved.current = sent;
      });
    },
    [actions, run],
  );

  /* ---------- height ---------- */

  const onHeightChange = (nextTexts: HeightTexts) => {
    setHText(nextTexts);
    const parsed = parseHeight(heightUnit, nextTexts);
    if (parsed.kind === "ok") {
      setHeightOk(true);
      setTouched((t) => ({ ...t, height: false }));
      commit("heightCm", parsed.value, heightUnit, weightUnit);
    } else if (parsed.kind === "empty") {
      setHeightOk(true);
      setTouched((t) => ({ ...t, height: false }));
      commit("heightCm", null, heightUnit, weightUnit);
    } else {
      setHeightOk(false);
    }
  };

  const onHeightBlur = () => {
    setTouched((t) => ({ ...t, height: true }));
    if (heightParsed.kind === "ok" || heightParsed.kind === "empty") {
      setHText(heightTexts(canonRef.current.heightCm, heightUnit));
    }
  };

  /* ---------- weight ---------- */

  const onWeightChange = (text: string) => {
    setWText(text);
    const parsed = parseWeight(weightUnit, text);
    if (parsed.kind === "ok") {
      setWeightOk(true);
      setTouched((t) => ({ ...t, weight: false }));
      commit("weightKg", parsed.value, heightUnit, weightUnit);
    } else if (parsed.kind === "empty") {
      setWeightOk(true);
      setTouched((t) => ({ ...t, weight: false }));
      commit("weightKg", null, heightUnit, weightUnit);
    } else {
      setWeightOk(false);
    }
  };

  const onWeightBlur = () => {
    setTouched((t) => ({ ...t, weight: true }));
    if (weightParsed.kind === "ok" || weightParsed.kind === "empty") {
      setWText(weightText(canonRef.current.weightKg, weightUnit));
    }
  };

  /* ---------- waist ---------- */

  const onWaistChange = (text: string) => {
    setWaistTxt(text);
    const parsed = parseWaist(heightUnit, text);
    if (parsed.kind === "ok") {
      setWaistOk(true);
      setTouched((t) => ({ ...t, waist: false }));
      commit("waistCm", parsed.value, heightUnit, weightUnit);
    } else if (parsed.kind === "empty") {
      setWaistOk(true);
      setTouched((t) => ({ ...t, waist: false }));
      commit("waistCm", null, heightUnit, weightUnit);
    } else {
      setWaistOk(false);
    }
  };

  const onWaistBlur = () => {
    setTouched((t) => ({ ...t, waist: true }));
    if (waistParsed.kind === "ok" || waistParsed.kind === "empty") {
      setWaistTxt(waistText(canonRef.current.waistCm, heightUnit));
    }
  };

  /* ---------- unit pickers: convert the display, never the stored value ---------- */

  const switchHeightUnit = (next: HeightUnit) => {
    if (next === heightUnit) return;
    const prev = heightUnit;
    const { heightCm, waistCm } = canonRef.current;
    setHeightUnit(next);
    setHText(heightTexts(heightCm, next));
    setWaistTxt(waistText(waistCm, next));
    setHeightOk(true);
    setWaistOk(true);
    setTouched((t) => ({ ...t, height: false, waist: false }));
    /* Only the unit is written; any other unit already chosen rides along so it is not lost. */
    const patch: BodyPatch = { heightUnit: next };
    if (unitsSaved.current.weightUnit !== weightUnit) patch.weightUnit = weightUnit;
    const sent = { heightUnit: next, weightUnit };
    void run(() => actions.saveBody(patch)).then((res) => {
      if (res.ok) {
        unitsSaved.current = sent;
      } else {
        setHeightUnit(prev);
        setHText(heightTexts(heightCm, prev));
        setWaistTxt(waistText(waistCm, prev));
      }
    });
  };

  const switchWeightUnit = (next: WeightUnit) => {
    if (next === weightUnit) return;
    const prev = weightUnit;
    const { weightKg } = canonRef.current;
    setWeightUnit(next);
    setWText(weightText(weightKg, next));
    setWeightOk(true);
    setTouched((t) => ({ ...t, weight: false }));
    const patch: BodyPatch = { weightUnit: next };
    if (unitsSaved.current.heightUnit !== heightUnit) patch.heightUnit = heightUnit;
    const sent = { heightUnit, weightUnit: next };
    void run(() => actions.saveBody(patch)).then((res) => {
      if (res.ok) {
        unitsSaved.current = sent;
      } else {
        setWeightUnit(prev);
        setWText(weightText(weightKg, prev));
      }
    });
  };

  const anyWorking = bmi.status !== "missing" || whtr.status !== "missing";

  return (
    <div className="mt-7 grid gap-[22px]">
      {/* Height */}
      <div className="grid gap-1.5">
        <label htmlFor={heightUnit === "cm" ? "height" : "height-ft"} className={LABEL}>
          Height
        </label>
        <div className={cn(FIELD_BOX, heightError && FIELD_ERROR)}>
          {heightUnit === "cm" ? (
            <input
              id="height"
              inputMode="decimal"
              autoComplete="off"
              value={hText.cm}
              aria-invalid={heightError ? true : undefined}
              aria-describedby={heightError ? "heightError" : undefined}
              onChange={(e) => onHeightChange({ ...hText, cm: cleanDecimalInput(e.target.value, 3, 1) })}
              onBlur={onHeightBlur}
              className={cn(INPUT, "num")}
            />
          ) : (
            <div className="flex h-full min-w-0 flex-1 items-center pl-3">
              <input
                id="height-ft"
                aria-label="Height, feet"
                inputMode="numeric"
                autoComplete="off"
                value={hText.feet}
                aria-invalid={heightError ? true : undefined}
                aria-describedby={heightError ? "heightError" : undefined}
                onChange={(e) =>
                  onHeightChange({ ...hText, feet: e.target.value.replace(/\D/g, "").slice(0, 2) })
                }
                onBlur={onHeightBlur}
                className={cn(INPUT, "num px-0 text-center")}
              />
              <span aria-hidden="true" className="pr-2 text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)]">
                ft
              </span>
              <input
                aria-label="Height, inches"
                inputMode="decimal"
                autoComplete="off"
                value={hText.inches}
                aria-invalid={heightError ? true : undefined}
                aria-describedby={heightError ? "heightError" : undefined}
                onChange={(e) =>
                  onHeightChange({ ...hText, inches: cleanDecimalInput(e.target.value, 2, 1) })
                }
                onBlur={onHeightBlur}
                className={cn(INPUT, "num px-0 text-center")}
              />
              <span aria-hidden="true" className="text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)]">
                in
              </span>
            </div>
          )}
          <select
            aria-label="Height unit"
            value={heightUnit}
            onChange={(e) => switchHeightUnit(e.target.value as HeightUnit)}
            className={SELECT}
            style={SELECT_STYLE}
          >
            {HEIGHT_UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
        {heightError ? (
          <p className="text-[length:var(--t-small)]">
            <ErrorText id="heightError">{heightError}</ErrorText>
          </p>
        ) : null}
      </div>

      {/* Weight */}
      <div className="grid gap-1.5">
        <label htmlFor="weight" className={LABEL}>
          Weight
        </label>
        <div className={cn(FIELD_BOX, weightError && FIELD_ERROR)}>
          <input
            id="weight"
            inputMode="decimal"
            autoComplete="off"
            value={wText}
            aria-invalid={weightError ? true : undefined}
            aria-describedby={weightError ? "weightError" : undefined}
            onChange={(e) => onWeightChange(cleanDecimalInput(e.target.value, weightUnit === "kg" ? 3 : 4, 1))}
            onBlur={onWeightBlur}
            className={cn(INPUT, "num")}
          />
          <select
            aria-label="Weight unit"
            value={weightUnit}
            onChange={(e) => switchWeightUnit(e.target.value as WeightUnit)}
            className={SELECT}
            style={SELECT_STYLE}
          >
            {WEIGHT_UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
        {weightError ? (
          <p className="text-[length:var(--t-small)]">
            <ErrorText id="weightError">{weightError}</ErrorText>
          </p>
        ) : null}
      </div>

      {/* Waist (optional; follows the height unit) */}
      <div className="grid gap-1.5">
        <label htmlFor="waist" className={LABEL}>
          Waist{" "}
          <small className="ml-1.5 font-[family-name:var(--fb)] text-[length:var(--t-small)] font-semibold text-[var(--muted-foreground)]">
            Optional
          </small>
        </label>
        <div className={cn(FIELD_BOX, waistError && FIELD_ERROR)}>
          <input
            id="waist"
            inputMode="decimal"
            autoComplete="off"
            value={waistTxt}
            aria-invalid={waistError ? true : undefined}
            aria-describedby={waistError ? "waistError waistHint" : "waistHint"}
            onChange={(e) => onWaistChange(cleanDecimalInput(e.target.value, 3, 1))}
            onBlur={onWaistBlur}
            className={cn(INPUT, "num")}
          />
          <select
            aria-label="Waist unit"
            value={waistUnit(heightUnit)}
            onChange={(e) => switchHeightUnit(e.target.value === "cm" ? "cm" : "ft_in")}
            className={SELECT}
            style={SELECT_STYLE}
          >
            <option value="cm">cm</option>
            <option value="in">in</option>
          </select>
        </div>
        <p id="waistHint" className={HINT}>
          Measured around the navel, after breathing out.
        </p>
        {waistError ? (
          <p className="text-[length:var(--t-small)]">
            <ErrorText id="waistError">{waistError}</ErrorText>
          </p>
        ) : null}
      </div>

      {/* Worked out from the values filled in; nothing is shown without them. */}
      <div aria-live="polite" className="grid grid-cols-2 gap-3 max-[340px]:grid-cols-1">
        {bmi.status !== "missing" ? <ResultCard title="Body-mass index" result={bmi} /> : null}
        {whtr.status !== "missing" ? <ResultCard title="Waist to height" result={whtr} /> : null}
      </div>

      {anyWorking ? (
        <div className="grid gap-3">
          <button
            type="button"
            aria-expanded={showWorking}
            aria-controls="bodyWorking"
            onClick={() => setShowWorking((v) => !v)}
            className="inline-flex min-h-11 items-center justify-self-start font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4"
          >
            {showWorking ? "Hide the working" : "Show the working"}
          </button>
          {showWorking ? (
            <div id="bodyWorking" className="grid gap-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 text-[length:var(--t-small)]">
              {bmi.status !== "missing" ? (
                <Working
                  result={bmi}
                  inputs={
                    bmi.status === "ok"
                      ? `${formatTrim(canon.weightKg ?? 0, 1)} kg ÷ (${formatTrim((canon.heightCm ?? 0) / 100, 2)} m)²`
                      : null
                  }
                />
              ) : null}
              {whtr.status !== "missing" ? (
                <Working
                  result={whtr}
                  inputs={
                    whtr.status === "ok"
                      ? `${formatTrim(canon.waistCm ?? 0, 1)} cm ÷ ${formatTrim(canon.heightCm ?? 0, 1)} cm`
                      : null
                  }
                />
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <SaveStatus state={state} />
    </div>
  );
}

function ResultCard({ title, result }: { title: string; result: BodyResult }) {
  if (result.status === "missing") return null;
  return (
    <div className="rounded-[var(--r-card)] bg-[var(--sea-tint)] p-3.5 text-[var(--primary)]">
      <span className="block text-[length:var(--t-small)] leading-[1.3]">{title}</span>
      {result.status === "ok" ? (
        <>
          <b className="num mt-1.5 block text-[length:var(--t-section)] leading-none font-medium">
            {result.display}
          </b>
          <p className="mt-1.5 text-[length:var(--t-small)] leading-[1.4]">{result.note}</p>
        </>
      ) : (
        <p className="mt-1.5 text-[length:var(--t-small)] leading-[1.4]">{result.reason}</p>
      )}
    </div>
  );
}

function Working({ result, inputs }: { result: Exclude<BodyResult, { status: "missing" }>; inputs: string | null }) {
  return (
    <div className="grid gap-1">
      <b className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">{result.formula.name}</b>
      <p>
        <span className="num">{result.formula.expression}</span>
      </p>
      {inputs ? (
        <p>
          <span className="num">{inputs}</span>
        </p>
      ) : null}
      <p className="text-[var(--muted-foreground)]">{result.formula.source}</p>
      <p className="text-[var(--muted-foreground)]">
        Formula <span className="num">{result.formula.id}</span> v<span className="num">{result.formula.version}</span>
      </p>
    </div>
  );
}
