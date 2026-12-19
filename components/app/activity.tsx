"use client";

import * as React from "react";
import {
  addActivityEntry,
  deleteActivityEntry,
  updateActivityEntry,
} from "@/app/app/daily/actions";
import { ShowMeHow } from "@/components/guides/show-me-how";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import {
  activityKcal,
  activityLabel,
  activityPace,
  formatDuration,
} from "@/engine/quick-log";
import {
  formatDistance,
  formatPaceForUnit,
  groupActivitiesByDay,
  weekActivityMinutes,
  type ActivityLogEntry,
  type DistanceUnit,
} from "@/lib/daily";

/*
 * Activity (UI-BRIEF 5.2): this week's entries, an add and edit form, and the
 * 150 to 300 minute weekly target. Numbers are worked out with the fixed MET
 * table and the owner's weight when known; a missing weight leaves kcal blank.
 */
const ACTIVITY_OPTIONS = [
  { value: "run", label: "Run" },
  { value: "walk", label: "Walk" },
  { value: "cycle", label: "Cycle" },
  { value: "swim", label: "Swim" },
  { value: "other", label: "Other" },
] as const;

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";
const SELECT =
  "h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3.5 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]";

type FormState = {
  activity: string;
  distance: string;
  minutes: string;
  seconds: string;
  note: string;
};

const EMPTY_FORM: FormState = {
  activity: "run",
  distance: "",
  minutes: "",
  seconds: "",
  note: "",
};

function formatLogTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

function distanceForInput(distanceKm: number | null, unit: DistanceUnit): string {
  if (distanceKm === null) return "";
  const value = unit === "mi" ? distanceKm / 1.609344 : distanceKm;
  return String(Math.round(value * 100) / 100);
}

function formFromEntry(entry: ActivityLogEntry, unit: DistanceUnit): FormState {
  const durationS = entry.durationS ?? 0;
  return {
    activity: entry.activity,
    distance: distanceForInput(entry.distanceKm, unit),
    minutes: entry.durationS === null ? "" : String(Math.floor(durationS / 60)),
    seconds: entry.durationS === null ? "" : String(durationS % 60),
    note: entry.note ?? "",
  };
}

export function ActivityScreen({
  initialActivities,
  weightKg,
  distanceUnit,
  sample = false,
}: {
  initialActivities: ActivityLogEntry[];
  weightKg: number | null;
  distanceUnit: DistanceUnit;
  sample?: boolean;
}) {
  const [rows, setRows] = React.useState(initialActivities);
  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<{ kind: "saved" | "error"; message: string } | null>(
    null,
  );
  const [localTime, setLocalTime] = React.useState(false);
  const formRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => {
    setRows(initialActivities);
  }, [initialActivities]);

  React.useEffect(() => {
    setLocalTime(true);
  }, []);

  const minutes = weekActivityMinutes(
    rows.map((row) => ({ created_at: row.createdAt, duration_s: row.durationS })),
    new Date(),
  );
  const pct = Math.min(100, (minutes / 300) * 100);
  const groups = groupActivitiesByDay(rows, new Date(), localTime ? undefined : "UTC");

  const focusList = () => {
    window.setTimeout(() => {
      listRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      listRef.current?.focus({ preventScroll: true });
    }, 0);
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (entry: ActivityLogEntry) => {
    setForm(formFromEntry(entry, distanceUnit));
    setEditingId(entry.id);
    setDeletingId(null);
    setNotice(null);
    formRef.current?.scrollIntoView({ block: "nearest" });
  };

  const handleSave = async () => {
    setNotice(null);

    let distanceKm: number | null = null;
    if (form.distance.trim() !== "") {
      const raw = Number(form.distance.trim().replace(",", "."));
      if (!Number.isFinite(raw) || raw <= 0) {
        setNotice({ kind: "error", message: "Enter a distance above 0." });
        return;
      }
      const km = distanceUnit === "mi" ? raw * 1.609344 : raw;
      distanceKm = Math.round(km * 100) / 100;
    }

    const minutesText = form.minutes.trim();
    const secondsText = form.seconds.trim();
    const minutesValue = minutesText === "" ? 0 : Number(minutesText);
    const secondsValue = secondsText === "" ? 0 : Number(secondsText);
    if (!Number.isFinite(minutesValue) || minutesValue < 0) {
      setNotice({ kind: "error", message: "Enter minutes of 0 or more." });
      return;
    }
    if (!Number.isFinite(secondsValue) || secondsValue < 0 || secondsValue >= 60) {
      setNotice({ kind: "error", message: "Seconds go from 0 to 59." });
      return;
    }
    const totalSeconds = Math.round(minutesValue * 60 + secondsValue);
    const durationS = totalSeconds > 0 ? totalSeconds : null;

    if (distanceKm === null && durationS === null) {
      setNotice({ kind: "error", message: "Add a distance or a time." });
      return;
    }

    const activity = form.activity;
    const note = form.note.trim() ? form.note.trim() : null;
    const input = { activity, distanceKm, durationS, note };

    if (sample) {
      const existing = editingId ? rows.find((row) => row.id === editingId) : undefined;
      const entry: ActivityLogEntry = {
        id: editingId ?? `sample-${Date.now()}`,
        activity,
        distanceKm,
        durationS,
        paceSPerKm: activityPace(distanceKm, durationS),
        kcal: activityKcal(activity, durationS, weightKg),
        note,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      setRows((prev) =>
        editingId ? prev.map((row) => (row.id === editingId ? entry : row)) : [entry, ...prev],
      );
      resetForm();
      setNotice({ kind: "saved", message: editingId ? "Activity updated." : "Activity saved." });
      focusList();
      return;
    }

    setBusy(true);
    try {
      const result = editingId
        ? await updateActivityEntry(editingId, input)
        : await addActivityEntry(input);
      if (!result.ok) {
        setNotice({ kind: "error", message: result.error });
        return;
      }
      setRows((prev) =>
        editingId
          ? prev.map((row) => (row.id === editingId ? result.entry : row))
          : [result.entry, ...prev],
      );
      resetForm();
      setNotice({
        kind: "saved",
        message: editingId ? "Activity updated." : "Activity saved.",
      });
      focusList();
    } catch {
      setNotice({
        kind: "error",
        message: "That activity wasn't saved. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setNotice(null);
    if (sample) {
      setRows((prev) => prev.filter((row) => row.id !== id));
      if (editingId === id) resetForm();
      setDeletingId(null);
      return;
    }
    setBusy(true);
    try {
      const result = await deleteActivityEntry(id);
      if (!result.ok) {
        setNotice({ kind: "error", message: result.error });
        return;
      }
      setRows((prev) => prev.filter((row) => row.id !== id));
      if (editingId === id) resetForm();
      setDeletingId(null);
    } catch {
      setNotice({
        kind: "error",
        message: "That activity wasn't deleted. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5"
      aria-labelledby="activityH"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="activityH" className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
          Activity
        </h2>
        <div className="flex items-center gap-2">
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
          <Tag tone="daily">This week</Tag>
        </div>
      </div>

      <div>
        <p className="leading-none">
          <span className="num text-[length:var(--t-section)] font-medium">{minutes}</span>
          <small className="ml-1.5 text-[length:var(--base)] text-[var(--muted-foreground)]">
            of <span className="num">150</span> min
          </small>
        </p>
        <div
          role="progressbar"
          aria-label="Active minutes this week"
          aria-valuemin={0}
          aria-valuemax={300}
          aria-valuenow={Math.min(minutes, 300)}
          aria-valuetext={`${minutes} active minutes this week. 150 is the minimum, 300 is the goal.`}
          className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
        >
          <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-[var(--surface)]"
          />
        </div>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          <span className="num">150</span> minutes is the minimum. <span className="num">300</span> is the goal.
        </p>
      </div>

      <div className="mt-5">
        <h3
          ref={listRef}
          tabIndex={-1}
          className="scroll-mt-20 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold outline-none"
        >
          All activity
        </h3>
        {notice?.kind === "saved" ? (
          <Notice kind="saved" className="mt-2" role="status">
            {notice.message}
          </Notice>
        ) : null}
        {rows.length === 0 ? (
          <div className="mt-2">
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              No activity logged yet. Add one below.
            </p>
            <ShowMeHow href="/app/guides/how-the-quick-log-reads-a-sentence" />
          </div>
        ) : (
          <div className="mt-2 grid gap-4">
            {groups.map((group) => (
              <section key={group.key} aria-labelledby={`activity-day-${group.key}`}>
                <h4
                  id={`activity-day-${group.key}`}
                  className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]"
                >
                  {group.label}
                </h4>
                <ul className="mt-1 border-t border-[var(--border)]">
                  {group.entries.map((row) => {
                    const parts: string[] = [];
                    if (row.distanceKm !== null) {
                      parts.push(formatDistance(row.distanceKm, distanceUnit));
                    }
                    if (row.durationS !== null) parts.push(formatDuration(row.durationS));
                    if (row.paceSPerKm !== null) {
                      parts.push(formatPaceForUnit(row.paceSPerKm, distanceUnit));
                    }
                    if (row.kcal !== null) parts.push(`${row.kcal} kcal`);
                    return (
                      <li
                        key={row.id}
                        className="border-b border-[var(--border)] py-3 last:border-b-0"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <b className="font-[family-name:var(--fh)] font-extrabold">
                            {activityLabel(row.activity)}
                          </b>
                          <time
                            dateTime={row.createdAt}
                            className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]"
                          >
                            {formatLogTime(row.createdAt, localTime ? undefined : "UTC")}
                          </time>
                        </div>
                        {parts.length > 0 ? (
                          <p className="mt-1">
                            <span className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                              {parts.join(" · ")}
                            </span>
                          </p>
                        ) : null}
                        {row.note ? (
                          <p className="mt-1 text-[length:var(--t-small)] italic text-[var(--muted-foreground)]">
                            {row.note}
                          </p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => startEdit(row)}
                            disabled={busy}
                          >
                            Edit
                          </Button>
                          {deletingId === row.id ? (
                            <>
                              <Button
                                type="button"
                                variant="destructive"
                                size="xs"
                                onClick={() => void handleDelete(row.id)}
                                disabled={busy}
                              >
                                Delete
                              </Button>
                              <Button
                                type="button"
                                variant="quiet"
                                size="xs"
                                onClick={() => setDeletingId(null)}
                                disabled={busy}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              variant="quiet"
                              size="xs"
                              onClick={() => setDeletingId(row.id)}
                              disabled={busy}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <div ref={formRef} className="mt-5 border-t border-[var(--border)] pt-4">
        <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          {editingId ? "Edit activity" : "Add activity"}
        </h3>

        <div className="mt-3 grid gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="activityKind" className={LABEL}>
              Activity
            </label>
            <select
              id="activityKind"
              value={form.activity}
              onChange={(event) => setForm((prev) => ({ ...prev, activity: event.target.value }))}
              className={SELECT}
            >
              {ACTIVITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="activityDistance" className={LABEL}>
              Distance ({distanceUnit})
            </label>
            <Input
              id="activityDistance"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.distance}
              onChange={(event) => setForm((prev) => ({ ...prev, distance: event.target.value }))}
              placeholder="Optional"
            />
          </div>

          <fieldset className="grid gap-1.5">
            <legend className={LABEL}>Time</legend>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <label htmlFor="activityMinutes" className={HINT}>
                  Minutes
                </label>
                <Input
                  id="activityMinutes"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={form.minutes}
                  onChange={(event) => setForm((prev) => ({ ...prev, minutes: event.target.value }))}
                  placeholder="0"
                />
              </div>
              <div className="grid gap-1">
                <label htmlFor="activitySeconds" className={HINT}>
                  Seconds
                </label>
                <Input
                  id="activitySeconds"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="59"
                  step="1"
                  value={form.seconds}
                  onChange={(event) => setForm((prev) => ({ ...prev, seconds: event.target.value }))}
                  placeholder="0"
                />
              </div>
            </div>
          </fieldset>

          <div className="grid gap-1.5">
            <label htmlFor="activityNote" className={LABEL}>
              Note (optional)
            </label>
            <Input
              id="activityNote"
              type="text"
              value={form.note}
              onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="How it felt"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-start gap-2.5">
          <Button type="button" onClick={() => void handleSave()} disabled={busy}>
            {busy ? "Saving…" : editingId ? "Save changes" : "Add activity"}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                setNotice(null);
              }}
              disabled={busy}
            >
              Cancel
            </Button>
          ) : null}
          {notice?.kind === "error" ? (
            <div className="min-w-[220px] flex-1">
              <Notice kind="error" role="alert">
                {notice.message}
              </Notice>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
