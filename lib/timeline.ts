/*
 * The timeline (UI-BRIEF 3.3, approved design 08-timeline): every event from
 * timeline_events, newest first, grouped by day. Database wording is mapped to
 * screen wording here (PHASE-B-DECISIONS 5); pure functions, so the page and
 * the preview agree and nothing invents an event.
 */
import { SHARE_KEYS, type ShareKey, type SharingChoices } from "./card";
import { isUnreadTimelineEvent } from "./unread";

export type EssentialCounts = {
  allergies: number;
  medications: number;
  conditions: number;
  devices: number;
};

export { activityTimelineSummary, mealTimelineSummary } from "./timeline-summary";

export const TIMELINE_FILTERS = [
  { key: "all", label: "All" },
  { key: "daily", label: "Daily" },
  { key: "record", label: "Record" },
  { key: "emergencies", label: "Emergencies and drills" },
  { key: "card_scans", label: "Card scans" },
  { key: "lab_reports", label: "Lab reports" },
] as const;

export type TimelineFilter = (typeof TIMELINE_FILTERS)[number]["key"];
/** The filter a single event belongs to (never "all"). */
export type EventGroup = Exclude<TimelineFilter, "all">;

export type TimelineTone = "daily" | "record" | "emergency" | "card";
export type TimelineIcon =
  | "meal"
  | "activity"
  | "daily"
  | "record"
  | "emergency"
  | "drill"
  | "card"
  | "lab"
  | "scan";

/** One row on screen, already in screen wording. */
export type TimelineItem = {
  id: string;
  /** When it happened, ISO 8601 in UTC. */
  at: string;
  group: EventGroup;
  tone: TimelineTone;
  icon: TimelineIcon;
  title: string;
  detail: string;
  /** The screen that event belongs to. */
  href: string;
  /** True for an unseen card scan or emergency check. */
  unseen?: boolean;
};

export type TimelineRow = {
  id: string;
  at: string;
  kind: string;
  summary: string | null;
  detail?: string | null;
  seen_at?: string | null;
};

export type TimelineContext = {
  counts: EssentialCounts;
  sharing: SharingChoices;
};

/* Which filter each database kind belongs to. Kinds from later phases are listed
   now so their rows land in the right filter without a change here. */
const KIND_GROUP: Record<string, EventGroup> = {
  consent: "record",
  profile: "record",
  body: "record",
  essentials: "record",
  card: "record",
  meal: "daily",
  activity: "daily",
  sleep: "daily",
  reading: "daily",
  daily: "daily",
  drill: "emergencies",
  incident: "emergencies",
  emergency: "emergencies",
  card_scan: "card_scans",
  scan: "card_scans",
  lab_report: "lab_reports",
  lab: "lab_reports",
};

/* Where tapping a row goes. */
const GROUP_HREF: Record<EventGroup, string> = {
  daily: "/app/daily",
  record: "/app/record",
  emergencies: "/app/emergency",
  card_scans: "/app/settings/privacy#access-log",
  lab_reports: "/app/record",
};

const GROUP_FALLBACK_TITLE: Record<EventGroup, string> = {
  daily: "Daily update",
  record: "Record update",
  emergencies: "Emergency update",
  card_scans: "Card scan",
  lab_reports: "Lab report",
};

const GROUP_DETAIL: Record<EventGroup, string> = {
  daily: "Daily",
  record: "Record",
  emergencies: "Emergency",
  card_scans: "Card scan",
  lab_reports: "Lab report",
};

/* "a", "a and b", "a, b and c" */
export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  if (words.length === 2) return `${words[0]} and ${words[1]}`;
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/* "Record · 6 allergies, 3 medicines" from the owner's listed essentials. */
export function essentialsDetail(counts: EssentialCounts): string {
  const parts: string[] = [];
  if (counts.allergies > 0) parts.push(plural(counts.allergies, "allergy", "allergies"));
  if (counts.medications > 0) parts.push(plural(counts.medications, "medicine", "medicines"));
  if (counts.conditions > 0) parts.push(plural(counts.conditions, "condition", "conditions"));
  if (counts.devices > 0) parts.push(plural(counts.devices, "device", "devices"));
  return parts.length ? `Record · ${joinWords(parts)}` : "Record · none listed";
}

const SHARE_WORDS: Record<ShareKey, string> = {
  blood_group: "blood group",
  allergies: "allergies",
  medications: "medicines",
  conditions: "conditions",
  devices: "implants and devices",
  pregnancy: "pregnancy",
};

/* "Shows blood group and allergies" from the ticks on step 8. */
export function cardDetail(sharing: SharingChoices): string {
  const words = SHARE_KEYS.filter((k) => sharing[k]).map((k) => SHARE_WORDS[k]);
  return words.length ? `Shows ${joinWords(words)}` : "Shows nothing yet";
}

/* One database row in screen wording (PHASE-B-DECISIONS 5). */
export function toTimelineItem(row: TimelineRow, ctx: TimelineContext): TimelineItem {
  const group = KIND_GROUP[row.kind] ?? "record";
  const base = { id: row.id, at: row.at, group, unseen: isUnreadTimelineEvent(row) };
  const summary = row.summary?.trim() || "";
  const summaryLower = summary.toLowerCase();

  switch (row.kind) {
    case "consent": {
      const withdrawn = summaryLower.includes("withdrawn");
      return {
        ...base,
        tone: "record",
        icon: "record",
        title: withdrawn ? "You withdrew consent" : "You joined Pronoia",
        detail: withdrawn ? "Record · consent withdrawn" : "Record · consent given",
        href: GROUP_HREF.record,
      };
    }
    case "body":
      return {
        ...base,
        tone: "record",
        icon: "record",
        title: "Body measures saved",
        detail: "Record · height and weight",
        href: GROUP_HREF.record,
      };
    case "essentials":
      return {
        ...base,
        tone: "record",
        icon: "record",
        title: "Emergency essentials saved",
        detail: essentialsDetail(ctx.counts),
        href: GROUP_HREF.record,
      };
    case "profile":
      return {
        ...base,
        tone: "record",
        icon: "record",
        title: summary || "Profile step saved",
        detail: "Record · profile",
        href: GROUP_HREF.record,
      };
    case "card": {
      let title = "Your emergency card was made";
      let detail = cardDetail(ctx.sharing);
      if (summaryLower.includes("revoked")) {
        title = "Your emergency card was revoked";
        detail = "Record · old code stopped working";
      } else if (summaryLower.includes("replaced")) {
        title = "Your emergency card was replaced";
        detail = "Record · new code made";
      }
      return {
        ...base,
        tone: "card",
        icon: "card",
        title,
        detail,
        href: GROUP_HREF.record,
      };
    }
    case "activity":
      return {
        ...base,
        tone: "daily",
        icon: "activity",
        title: summary || "Activity",
        detail: GROUP_DETAIL.daily,
        href: GROUP_HREF.daily,
      };
    case "meal":
      return {
        ...base,
        tone: "daily",
        icon: "meal",
        title: summary || "Meal",
        detail: GROUP_DETAIL.daily,
        href: GROUP_HREF.daily,
      };
    case "drill": {
      const detail = row.detail?.trim();
      return {
        ...base,
        tone: "emergency",
        icon: "drill",
        title: summary || "Practice drill",
        detail: detail ? `Drill · ${detail}` : "Drill",
        href: GROUP_HREF.emergencies,
      };
    }
    case "emergency":
      return {
        ...base,
        tone: "emergency",
        icon: "emergency",
        title: summary || "Emergency check",
        detail: GROUP_DETAIL.emergencies,
        href: GROUP_HREF.emergencies,
      };
    case "card_scan":
      return {
        ...base,
        tone: "record",
        icon: "scan",
        title: summary || "Someone opened your emergency card",
        detail: GROUP_DETAIL.card_scans,
        href: GROUP_HREF.card_scans,
      };
    case "lab_report":
      return {
        ...base,
        tone: "record",
        icon: "lab",
        title: summary || "Lab result added",
        detail: GROUP_DETAIL.lab_reports,
        href: GROUP_HREF.lab_reports,
      };
  }

  /* Future kinds use their own plain summary; raw database kind text is never shown. */
  const title = summary || GROUP_FALLBACK_TITLE[group];
  if (group === "daily") {
    return { ...base, tone: "daily", icon: "daily", title, detail: GROUP_DETAIL.daily, href: GROUP_HREF.daily };
  }
  if (group === "emergencies") {
    return { ...base, tone: "emergency", icon: "emergency", title, detail: GROUP_DETAIL.emergencies, href: GROUP_HREF.emergencies };
  }
  if (group === "card_scans") {
    return { ...base, tone: "record", icon: "scan", title, detail: GROUP_DETAIL.card_scans, href: GROUP_HREF.card_scans };
  }
  if (group === "lab_reports") {
    return { ...base, tone: "record", icon: "lab", title, detail: GROUP_DETAIL.lab_reports, href: GROUP_HREF.lab_reports };
  }
  return { ...base, tone: "record", icon: "record", title, detail: GROUP_DETAIL.record, href: GROUP_HREF.record };
}

/* Every row as a screen item, newest first. */
export function timelineItems(rows: readonly TimelineRow[], ctx: TimelineContext): TimelineItem[] {
  return rows
    .map((row) => toTimelineItem(row, ctx))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/* ---------- days and times, in the viewer's own time zone ---------- */

type Zone = string | undefined; // undefined = the runtime's own zone

function ymd(date: Date, timeZone: Zone): [number, number, number] {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date);
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return [num("year"), num("month"), num("day")];
}

/* Days since 1970-01-01 in that zone, so two instants on the same day match. */
function dayNumber(date: Date, timeZone: Zone): number {
  const [y, m, d] = ymd(date, timeZone);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

function textIn(date: Date, options: Intl.DateTimeFormatOptions, timeZone: Zone): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(date);
}

/* "08:15", 24-hour, in the viewer's zone (or UTC before the browser takes over). */
export function timeOfDay(at: string | Date, timeZone?: string): string {
  const d = typeof at === "string" ? new Date(at) : at;
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("hour").padStart(2, "0")}:${get("minute").padStart(2, "0")}`;
}

export type DayGroup = {
  key: string;
  /** "Today", "Yesterday", or the weekday name. */
  label: string;
  /** "Wed 16 Dec" for today and yesterday, "14 Dec" for older days, in DM Mono. */
  date: string;
  items: TimelineItem[];
};

/* Group items (already newest first) by the day they happened. */
export function groupByDay(items: readonly TimelineItem[], now: Date, timeZone?: string): DayGroup[] {
  const today = dayNumber(now, timeZone);
  const groups: DayGroup[] = [];
  const byKey = new Map<string, DayGroup>();

  for (const item of items) {
    const when = new Date(item.at);
    const [y, m, d] = ymd(when, timeZone);
    const key = `${y}-${m}-${d}`;
    let group = byKey.get(key);
    if (!group) {
      const diff = today - dayNumber(when, timeZone);
      const weekdayShort = textIn(when, { weekday: "short" }, timeZone);
      const monthShort = textIn(when, { month: "short" }, timeZone);
      const label =
        diff === 0
          ? "Today"
          : diff === 1
            ? "Yesterday"
            : textIn(when, { weekday: "long" }, timeZone);
      group = {
        key,
        label,
        date: diff === 0 || diff === 1 ? `${weekdayShort} ${d} ${monthShort}` : `${d} ${monthShort}`,
        items: [],
      };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}
