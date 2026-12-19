/*
 * Plain summaries for the daily-log timeline triggers. Mirrors the SQL in
 * 0012_phase_d_daily_timeline.sql so the wording is tested and stays aligned.
 */

const ACTIVITY_LABELS: Readonly<Record<string, string>> = {
  run: "Run",
  walk: "Walk",
  cycle: "Cycle",
  swim: "Swim",
  yoga: "Yoga",
  gym: "Gym",
  hike: "Hike",
  dance: "Dance",
  other: "Other",
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function durationText(totalSeconds: number): string {
  const total = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${minutes}:${pad(seconds)}`;
}

function activityLabel(activity: string): string {
  const key = activity.trim().toLowerCase();
  if (ACTIVITY_LABELS[key]) return ACTIVITY_LABELS[key];
  const clean = activity.trim();
  if (!clean) return "Activity";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function activityTimelineSummary(input: {
  activity: string;
  distanceKm?: number | null;
  durationS?: number | null;
}): string {
  const parts: string[] = [];
  if (
    typeof input.distanceKm === "number" &&
    Number.isFinite(input.distanceKm) &&
    input.distanceKm >= 0
  ) {
    parts.push(`${input.distanceKm.toFixed(1)} km`);
  }
  if (
    typeof input.durationS === "number" &&
    Number.isFinite(input.durationS) &&
    input.durationS >= 0
  ) {
    parts.push(durationText(input.durationS));
  }
  const label = activityLabel(input.activity);
  return parts.length > 0 ? `${label}, ${parts.join(" · ")}` : label;
}

export function mealTimelineSummary(description: string): string {
  return description.trim();
}
