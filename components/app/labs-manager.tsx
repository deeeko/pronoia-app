"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  allowedUnitsFor,
  convertFromCanonicalUnit,
  formatLabNumber,
  LAB_MARKER_ORDER,
  LAB_MARKERS,
  preferredLabUnit,
  validateLabResultInput,
  type LabMarkerKey,
  type LabUnitPreference,
} from "@/engine/labs";
import type { LabActionResult, LabDeleteResult } from "@/app/app/record/labs/actions";
import type { LabResultEntry } from "@/lib/data/labs";
import { ErrorText } from "@/components/join/save-status";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const FIELD =
  "min-h-12 w-full min-w-0 rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]";
const PRIMARY_BTN =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:opacity-60";
const OUTLINE_BTN =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--primary)] bg-transparent px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--sea-tint)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:opacity-60";

function sortNewest(rows: LabResultEntry[]): LabResultEntry[] {
  return [...rows].sort(
    (a, b) =>
      b.takenOn.localeCompare(a.takenOn) ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

function formatTakenOn(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function LabsManager({
  initialResults,
  unitLab,
  homeCountryUnits,
  saveLabResult,
  deleteLabResult,
}: {
  initialResults: LabResultEntry[];
  unitLab: LabUnitPreference;
  homeCountryUnits: string;
  saveLabResult: (input: {
    id?: string | null;
    marker: string;
    value: number;
    unit: string;
    takenOn: string;
  }) => Promise<LabActionResult>;
  deleteLabResult: (id: string) => Promise<LabDeleteResult>;
}) {
  const router = useRouter();
  const [results, setResults] = React.useState(initialResults);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [marker, setMarker] = React.useState<LabMarkerKey>("haemoglobin");
  const [unit, setUnit] = React.useState(() =>
    preferredLabUnit("haemoglobin", unitLab, homeCountryUnits),
  );
  const [value, setValue] = React.useState("");
  const [takenOn, setTakenOn] = React.useState(() => todayIso());
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    setResults(initialResults);
  }, [initialResults]);

  const changeMarker = (next: LabMarkerKey) => {
    setMarker(next);
    if (!allowedUnitsFor(next).includes(unit)) {
      setUnit(preferredLabUnit(next, unitLab, homeCountryUnits));
    }
    setError(null);
  };

  const startEdit = (row: LabResultEntry) => {
    const displayUnit = preferredLabUnit(row.marker, unitLab, homeCountryUnits);
    const displayValue =
      convertFromCanonicalUnit(row.marker, row.value, displayUnit) ?? row.value;
    setEditingId(row.id);
    setMarker(row.marker);
    setUnit(displayUnit);
    setValue(formatLabNumber(displayValue));
    setTakenOn(row.takenOn);
    setError(null);
    formRef.current?.scrollIntoView({ block: "start" });
  };

  const resetForm = () => {
    setEditingId(null);
    setValue("");
    setError(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const checked = validateLabResultInput({ marker, value, unit, takenOn });
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setBusy(true);
    try {
      const result = await saveLabResult({
        id: editingId,
        marker: checked.marker,
        value: checked.canonicalValue,
        unit: checked.canonicalUnit,
        takenOn: checked.takenOn,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setResults((current) => {
        const next = editingId
          ? current.map((row) => (row.id === result.result.id ? result.result : row))
          : [...current, result.result];
        return sortNewest(next);
      });
      resetForm();
      router.refresh();
    } catch {
      setError("Your lab result wasn't saved. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await deleteLabResult(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setResults((current) => current.filter((row) => row.id !== id));
      if (editingId === id) resetForm();
      router.refresh();
    } catch {
      setError("That result wasn't deleted. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 sm:gap-5">
      <section className={CARD} aria-labelledby="addLabH">
        <h2 id="addLabH" className="text-[length:var(--t-card)]">
          {editingId ? "Edit lab result" : "Add a lab result"}
        </h2>
        <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          Enter the value and unit from your lab report. Pronoia stores it in one standard unit and
          shows it in your unit.
        </p>

        <form ref={formRef} onSubmit={(event) => void submit(event)} className="mt-4 grid gap-4">
          <div className="grid gap-1.5">
            <label htmlFor="labMarker" className={LABEL}>
              Marker
            </label>
            <select
              id="labMarker"
              value={marker}
              onChange={(event) => changeMarker(event.target.value as LabMarkerKey)}
              className={FIELD}
            >
              {LAB_MARKER_ORDER.map((key) => (
                <option key={key} value={key}>
                  {LAB_MARKERS[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
            <div className="grid gap-1.5">
              <label htmlFor="labValue" className={LABEL}>
                Value
              </label>
              <input
                id="labValue"
                inputMode="decimal"
                autoComplete="off"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="e.g. 5.4"
                className={cn(FIELD, "num")}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="labUnit" className={LABEL}>
                Unit
              </label>
              <select
                id="labUnit"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                className={FIELD}
              >
                {allowedUnitsFor(marker).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="labDate" className={LABEL}>
              Date of test
            </label>
            <input
              id="labDate"
              type="date"
              value={takenOn}
              max={todayIso()}
              onChange={(event) => setTakenOn(event.target.value)}
              className={FIELD}
            />
          </div>

          {error ? (
            <p role="alert" className="text-[length:var(--t-small)]">
              <ErrorText>{error}</ErrorText>
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={PRIMARY_BTN}>
              {busy ? "Saving…" : editingId ? "Save changes" : "Add result"}
            </button>
            {editingId ? (
              <button type="button" onClick={resetForm} disabled={busy} className={OUTLINE_BTN}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className={CARD} aria-labelledby="labsListH">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="labsListH" className="text-[length:var(--t-card)]">
            Your results
          </h2>
          <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Newest first
          </span>
        </div>

        {results.length === 0 ? (
          <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No lab results yet. Add your first one above.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {results.map((row) => {
              const displayUnit = preferredLabUnit(row.marker, unitLab, homeCountryUnits);
              const displayValue =
                convertFromCanonicalUnit(row.marker, row.value, displayUnit) ?? row.value;
              const label = LAB_MARKERS[row.marker].label;
              return (
                <li
                  key={row.id}
                  className="grid gap-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <b className="block font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                      {label}
                    </b>
                    <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
                      <span className="num font-[family-name:var(--fm)] font-medium text-[var(--primary)]">
                        {formatLabNumber(displayValue)}
                      </span>{" "}
                      {displayUnit} · {formatTakenOn(row.takenOn)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(row)}
                      disabled={busy}
                      aria-label={`Edit ${label} result`}
                      className={OUTLINE_BTN}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(row.id)}
                      disabled={busy}
                      aria-label={`Delete ${label} result`}
                      className={OUTLINE_BTN}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
