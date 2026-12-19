"use client";

import * as React from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { DataRow } from "@/components/ui/data-row";
import { Input } from "@/components/ui/input";
import {
  CALCULATOR_DISCLAIMER,
  CALCULATOR_SOURCES,
  GCS_EYE_OPTIONS,
  GCS_MOTOR_OPTIONS,
  GCS_VERBAL_OPTIONS,
  TBSA_AREA_KEYS,
  TBSA_AREA_LABELS,
  TBSA_RULE_OF_NINES,
  evaluateGcs,
  evaluateParkland,
  evaluateRts,
  evaluateShockIndex,
  tbsaFromRuleOfNines,
  type GcsPartInput,
  type TbsaAgeGroup,
  type TbsaAreaKey,
} from "@/engine/calculators";

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";
const CARD =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const SELECT =
  "h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]";
const BIG =
  "num font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums";

function parseNumber(value: string): number | null {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : Number.NaN;
}

function joinWords(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function parseGcsPart(value: string): GcsPartInput {
  if (value === "") return null;
  if (value === "not_testable") return "not_testable";
  return Number(value);
}

function ResultBlock({ children }: { children: React.ReactNode }) {
  return (
    <div
      aria-live="polite"
      className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4"
    >
      {children}
    </div>
  );
}

function Band({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-[6px] bg-[var(--sea-tint)] px-2 py-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
      {children}
    </span>
  );
}

function SourceNote({ source }: { source: string }) {
  return (
    <div className="mt-4 border-t border-[var(--border)] pt-3">
      <p className={HINT}>Source: {source}</p>
      <p className="mt-1 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
        {CALCULATOR_DISCLAIMER}
      </p>
    </div>
  );
}

function MissingLine({ missing }: { missing: readonly string[] }) {
  if (missing.length === 0) return null;
  return (
    <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
      Add {joinWords(missing)} to work this out.
    </p>
  );
}

function GcsCard() {
  const [eye, setEye] = React.useState("");
  const [verbal, setVerbal] = React.useState("");
  const [motor, setMotor] = React.useState("");
  const result = evaluateGcs({
    eye: parseGcsPart(eye),
    verbal: parseGcsPart(verbal),
    motor: parseGcsPart(motor),
  });

  return (
    <section aria-labelledby="gcsHeading" className={CARD}>
      <h2 id="gcsHeading" className="text-[length:var(--t-card)]">
        Glasgow Coma Scale
      </h2>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Score each part. A total needs all three.
      </p>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className={LABEL}>Eye opening</span>
          <select
            id="gcsEye"
            value={eye}
            onChange={(event) => setEye(event.target.value)}
            className={SELECT}
          >
            <option value="">Choose one</option>
            {GCS_EYE_OPTIONS.map((option) => (
              <option key={option.value} value={String(option.value)}>
                {option.value} — {option.label}
              </option>
            ))}
            <option value="not_testable">Not testable</option>
          </select>
        </label>

        <label className="grid gap-1.5">
          <span className={LABEL}>Verbal response</span>
          <select
            id="gcsVerbal"
            value={verbal}
            onChange={(event) => setVerbal(event.target.value)}
            className={SELECT}
          >
            <option value="">Choose one</option>
            {GCS_VERBAL_OPTIONS.map((option) => (
              <option key={option.value} value={String(option.value)}>
                {option.value} — {option.label}
              </option>
            ))}
            <option value="not_testable">Not testable</option>
          </select>
        </label>

        <label className="grid gap-1.5">
          <span className={LABEL}>Motor response</span>
          <select
            id="gcsMotor"
            value={motor}
            onChange={(event) => setMotor(event.target.value)}
            className={SELECT}
          >
            <option value="">Choose one</option>
            {GCS_MOTOR_OPTIONS.map((option) => (
              <option key={option.value} value={String(option.value)}>
                {option.value} — {option.label}
              </option>
            ))}
            <option value="not_testable">Not testable</option>
          </select>
        </label>
      </div>

      <ResultBlock>
        {result.status === "complete" ? (
          <>
            <p className={HINT}>Total</p>
            <p className={`${BIG} mt-1`}>{result.value}</p>
            <p className="mt-2">
              <Band>{result.bandLabel}</Band>
            </p>
            <p className={`mt-2 ${HINT}`}>
              Eye {result.parts[0].score} · Verbal {result.parts[1].score} · Motor{" "}
              {result.parts[2].score}
            </p>
          </>
        ) : (
          <>
            <ul className="grid gap-1.5">
              {result.parts.map((part) => (
                <li
                  key={part.key}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[var(--border)] pb-1.5 last:border-b-0 last:pb-0"
                >
                  <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                    {part.label}
                  </span>
                  <span className="font-bold">
                    {part.status === "scored"
                      ? `${part.score} — ${part.optionLabel}`
                      : part.status === "not_testable"
                        ? "Not testable"
                        : "Not chosen"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 font-bold">{result.reason}</p>
          </>
        )}
      </ResultBlock>

      <SourceNote source={CALCULATOR_SOURCES.gcs} />
    </section>
  );
}

function RtsCard() {
  const [gcs, setGcs] = React.useState("");
  const [sbp, setSbp] = React.useState("");
  const [rr, setRr] = React.useState("");
  const result = evaluateRts({
    gcs: parseNumber(gcs),
    systolicBp: parseNumber(sbp),
    respiratoryRate: parseNumber(rr),
  });

  return (
    <section aria-labelledby="rtsHeading" className={CARD}>
      <h2 id="rtsHeading" className="text-[length:var(--t-card)]">
        Revised Trauma Score
      </h2>
      <p className="mt-1 text-[var(--muted-foreground)]">
        GCS, systolic blood pressure and breathing, each coded then weighted.
      </p>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className={LABEL}>GCS (3 to 15)</span>
          <Input
            id="rtsGcs"
            type="number"
            inputMode="numeric"
            min="3"
            max="15"
            step="1"
            value={gcs}
            onChange={(event) => setGcs(event.target.value)}
            placeholder="For example, 13"
          />
        </label>
        <label className="grid gap-1.5">
          <span className={LABEL}>Systolic blood pressure (mmHg)</span>
          <Input
            id="rtsSbp"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={sbp}
            onChange={(event) => setSbp(event.target.value)}
            placeholder="For example, 110"
          />
        </label>
        <label className="grid gap-1.5">
          <span className={LABEL}>Respiratory rate (breaths a minute)</span>
          <Input
            id="rtsRr"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={rr}
            onChange={(event) => setRr(event.target.value)}
            placeholder="For example, 18"
          />
        </label>
      </div>

      <ResultBlock>
        {result.status === "ok" ? (
          <>
            <p className={HINT}>Revised Trauma Score</p>
            <p className={`${BIG} mt-1`}>{result.value?.toFixed(4)}</p>
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              points
            </p>
            <p className="mt-2">
              <Band>{result.bandLabel}</Band>
            </p>
            <p className={`mt-2 ${HINT}`}>
              Coded: GCS {result.coded?.gcs}, systolic BP {result.coded?.systolicBp}, breathing{" "}
              {result.coded?.respiratoryRate}.
            </p>
          </>
        ) : result.status === "missing" ? (
          <MissingLine missing={result.missing} />
        ) : (
          <p className="font-bold">{result.reason}</p>
        )}
      </ResultBlock>

      <details className="mt-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
          Coded ranges
        </summary>
        <ul className={`mt-2 grid list-disc gap-1 pl-5 ${HINT}`}>
          <li>GCS: 13–15 = 4, 9–12 = 3, 6–8 = 2, 4–5 = 1, 3 = 0.</li>
          <li>Systolic BP: over 89 = 4, 76–89 = 3, 50–75 = 2, 1–49 = 1, 0 = 0.</li>
          <li>Breathing: 10–29 = 4, over 29 = 3, 6–9 = 2, 1–5 = 1, 0 = 0.</li>
        </ul>
      </details>

      <SourceNote source={CALCULATOR_SOURCES.rts} />
    </section>
  );
}

function ShockIndexCard() {
  const [heartRate, setHeartRate] = React.useState("");
  const [sbp, setSbp] = React.useState("");
  const result = evaluateShockIndex({
    heartRate: parseNumber(heartRate),
    systolicBp: parseNumber(sbp),
  });

  return (
    <section aria-labelledby="shockHeading" className={CARD}>
      <h2 id="shockHeading" className="text-[length:var(--t-card)]">
        Shock index
      </h2>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Heart rate divided by systolic blood pressure.
      </p>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className={LABEL}>Heart rate (beats a minute)</span>
          <Input
            id="shockHr"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={heartRate}
            onChange={(event) => setHeartRate(event.target.value)}
            placeholder="For example, 90"
          />
        </label>
        <label className="grid gap-1.5">
          <span className={LABEL}>Systolic blood pressure (mmHg)</span>
          <Input
            id="shockSbp"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={sbp}
            onChange={(event) => setSbp(event.target.value)}
            placeholder="For example, 110"
          />
        </label>
      </div>
      <p className={`mt-3 ${HINT}`}>
        Normal range is 0.5 to 0.7. A shock index of 0.9 or higher is the threshold for concern.
      </p>

      <ResultBlock>
        {result.status === "ok" ? (
          <>
            <p className={HINT}>Shock index</p>
            <p className={`${BIG} mt-1`}>{result.value?.toFixed(2)}</p>
            <p className="mt-2">
              <Band>{result.bandLabel}</Band>
            </p>
          </>
        ) : result.status === "missing" ? (
          <MissingLine missing={result.missing} />
        ) : (
          <p className="font-bold">{result.reason}</p>
        )}
      </ResultBlock>

      <SourceNote source={CALCULATOR_SOURCES.shockIndex} />
    </section>
  );
}

function ParklandCard() {
  const [weight, setWeight] = React.useState("");
  const [tbsa, setTbsa] = React.useState("");
  const [ageGroup, setAgeGroup] = React.useState<TbsaAgeGroup>("adult");
  const [areas, setAreas] = React.useState<TbsaAreaKey[]>([]);

  const helperTbsa = tbsaFromRuleOfNines(ageGroup, areas);
  const result = evaluateParkland({
    weightKg: parseNumber(weight),
    tbsaPercent: parseNumber(tbsa),
  });

  const toggleArea = (key: TbsaAreaKey, checked: boolean) => {
    const next = checked ? [...areas, key] : areas.filter((item) => item !== key);
    setAreas(next);
    setTbsa(next.length > 0 ? String(tbsaFromRuleOfNines(ageGroup, next)) : "");
  };

  const changeAgeGroup = (next: TbsaAgeGroup) => {
    setAgeGroup(next);
    if (areas.length > 0) setTbsa(String(tbsaFromRuleOfNines(next, areas)));
  };

  return (
    <section aria-labelledby="parklandHeading" className={CARD}>
      <h2 id="parklandHeading" className="text-[length:var(--t-card)]">
        Parkland burn formula
      </h2>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Fluid estimate for the first 24 hours after a burn.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className={LABEL}>Body weight (kg)</span>
          <Input
            id="parklandWeight"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder="For example, 70"
          />
        </label>
        <label className="grid gap-1.5">
          <span className={LABEL}>% TBSA burned</span>
          <Input
            id="parklandTbsa"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            value={tbsa}
            onChange={(event) => setTbsa(event.target.value)}
            placeholder="For example, 20"
          />
        </label>
      </div>

      <div className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3.5">
        <h3 className={LABEL}>Rule of nines helper</h3>
        <p className={`mt-1 ${HINT}`}>Choose the age group and tick each area that is burned.</p>
        <label className="mt-3 grid gap-1.5">
          <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
            Age group
          </span>
          <select
            id="tbsaAge"
            value={ageGroup}
            onChange={(event) => changeAgeGroup(event.target.value as TbsaAgeGroup)}
            className={SELECT}
          >
            <option value="adult">Adult (15 and over)</option>
            <option value="child">Child (under 15)</option>
          </select>
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {TBSA_AREA_KEYS.map((key) => (
            <label
              key={key}
              htmlFor={`tbsa-${key}`}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            >
              <Checkbox
                id={`tbsa-${key}`}
                checked={areas.includes(key)}
                onCheckedChange={(checked) => toggleArea(key, checked === true)}
              />
              <span className="min-w-0 text-[length:var(--t-small)] font-bold">
                {TBSA_AREA_LABELS[key]}
              </span>
              <span className="num ml-auto text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                {TBSA_RULE_OF_NINES[ageGroup][key]}%
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-[length:var(--t-small)] font-bold">
          Rule of nines total:{" "}
          <span className="num font-[family-name:var(--fm)] font-medium">{helperTbsa}%</span>
        </p>
        <p className={`mt-1 ${HINT}`}>Ticking an area fills the % TBSA field.</p>
        <p className={`mt-2 ${HINT}`}>Source: {CALCULATOR_SOURCES.tbsa}</p>
      </div>

      <ResultBlock>
        {result.status === "ok" ? (
          <>
            <p className={HINT}>First 24 hours</p>
            <p className={`${BIG} mt-1`}>{result.value} mL</p>
            <p className="mt-2">
              <Band>{result.band}</Band>
            </p>
            <div className="mt-3">
              <DataRow label="First 8 hours" mono>
                {result.first8hMl} mL
              </DataRow>
              <DataRow label="Next 16 hours" mono>
                {result.next16hMl} mL
              </DataRow>
            </div>
            <p className={`mt-2 ${HINT}`}>
              Give half in the first 8 hours and half over the next 16 hours.
            </p>
          </>
        ) : result.status === "missing" ? (
          <MissingLine missing={result.missing} />
        ) : (
          <p className="font-bold">{result.reason}</p>
        )}
      </ResultBlock>

      <SourceNote source={CALCULATOR_SOURCES.parkland} />
    </section>
  );
}

export function CalculatorsView() {
  return (
    <div className="mx-auto w-full max-w-[960px]">
      <Link
        href="/help"
        className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Back to emergency help
      </Link>
      <h1 className="mt-3 text-[length:var(--t-section)]">Emergency calculators</h1>
      <p className="mt-2 max-w-[62ch] text-[var(--muted-foreground)]">
        Work out a score or a fluid estimate. These are tools, not a diagnosis. The call-taker&apos;s
        instructions come first.
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2 lg:gap-5">
        <GcsCard />
        <RtsCard />
        <ShockIndexCard />
        <ParklandCard />
      </div>
    </div>
  );
}
