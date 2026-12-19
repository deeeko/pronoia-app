"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markTimelineSeen } from "@/app/app/seen-actions";
import {
  ChevronRight,
  FilePlus,
  FlaskConical,
  HeartPulse,
  PersonRunning,
  ScanLine,
  Siren,
  Soup,
  type LucideIcon,
} from "lucide-react";
import { Spark } from "@/components/card/spark";
import { ShowMeHow } from "@/components/guides/show-me-how";
import {
  groupByDay,
  timeOfDay,
  TIMELINE_FILTERS,
  type TimelineFilter,
  type TimelineIcon,
  type TimelineItem,
  type TimelineTone,
} from "@/lib/timeline";
import { cn } from "@/lib/utils";

/*
 * The timeline screen (UI-BRIEF 3.3, approved design 08-timeline): filter pills,
 * events grouped by day (Today / Yesterday / weekday), and the empty state.
 * The server cannot know the owner's time zone, so the days and times are first
 * drawn in UTC (matching the server's HTML) and then set to the owner's clock
 * once the page is in the browser, as on Home.
 */

const ICONS: Record<Exclude<TimelineIcon, "card">, LucideIcon> = {
  meal: Soup,
  activity: PersonRunning,
  daily: HeartPulse,
  record: FilePlus,
  emergency: Siren,
  drill: Siren,
  lab: FlaskConical,
  scan: ScanLine,
};

const TONES: Record<Exclude<TimelineTone, "card">, string> = {
  daily: "bg-[var(--leaf-tint)] text-[var(--primary)]",
  record: "bg-[var(--sea-tint)] text-[var(--primary)]",
  emergency: "bg-[var(--red-tint)] text-[var(--emergency)]",
};

function EventRow({
  item,
  timeZone,
  showUnseen = false,
}: {
  item: TimelineItem;
  timeZone?: string;
  showUnseen?: boolean;
}) {
  const Icon = item.icon === "card" ? null : ICONS[item.icon];
  return (
    <Link
      href={item.href}
      className="-mx-3.5 grid grid-cols-[44px_minmax(0,1fr)_auto_20px] items-center gap-x-3.5 gap-y-1 rounded-[var(--r-btn)] border-b border-[var(--border)] px-3.5 py-3 no-underline transition-colors hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-11 items-center justify-center rounded-[var(--r-btn)]",
          item.tone === "card" ? "text-[var(--on-dark)]" : TONES[item.tone],
        )}
        style={item.tone === "card" ? { background: "var(--sheen), var(--tile)" } : undefined}
      >
        {item.tone === "card" ? (
          <Spark className="size-[26px]" />
        ) : Icon ? (
          <Icon aria-hidden="true" className="size-6" />
        ) : null}
      </span>
      <span className="min-w-0">
        <span className="flex items-start gap-2">
          {showUnseen ? (
            <span
              aria-hidden="true"
              className="mt-2 size-2 shrink-0 rounded-full bg-[var(--primary)]"
            />
          ) : null}
          <b className="block font-[family-name:var(--fh)] text-[length:var(--base)] leading-[1.25] font-extrabold">
            {showUnseen ? <span className="sr-only">Unseen. </span> : null}
            {item.title}
          </b>
        </span>
        <span className="mt-0.5 block font-[family-name:var(--fb)] text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          {item.detail}
        </span>
      </span>
      <time
        dateTime={item.at}
        className="num text-[length:var(--t-small)] leading-none font-medium text-[var(--primary)]"
      >
        {timeOfDay(item.at, timeZone)}
      </time>
      <ChevronRight aria-hidden="true" className="size-5 text-[var(--muted-foreground)]" />
    </Link>
  );
}

const EMPTY_STATES: Record<
  TimelineFilter,
  { title: string; body: string; href: string; action: string }
> = {
  all: {
    title: "Nothing here yet",
    body: "Everything you log, save or scan shows up here, newest first.",
    href: "/app/daily",
    action: "Log your first day",
  },
  daily: {
    title: "No daily logs yet",
    body: "Meals and activities you log will show here.",
    href: "/app/daily",
    action: "Open Daily",
  },
  record: {
    title: "No record events yet",
    body: "Profile steps, consent and card changes will show here.",
    href: "/app/record",
    action: "Open your record",
  },
  emergencies: {
    title: "No emergency checks or drills yet",
    body: "Real emergency checks and practice drills will show here.",
    href: "/app/emergency",
    action: "Open Emergency",
  },
  card_scans: {
    title: "No card scans yet",
    body: "When someone opens your card or record, it will show here.",
    href: "/app/settings/privacy#access-log",
    action: "Open privacy",
  },
  lab_reports: {
    title: "No lab reports yet",
    body: "Lab results will show here when they are added.",
    href: "/app/record",
    action: "Open your record",
  },
};

function EmptyTimeline({ filter }: { filter: TimelineFilter }) {
  const empty = EMPTY_STATES[filter];
  return (
    <div className="mx-auto mt-6 max-w-[420px] px-4 py-12 text-center">
      <div
        aria-hidden="true"
        className="tl-art mx-auto mb-5 flex size-[120px] items-center justify-center rounded-[28px] shadow-[0_18px_32px_-16px_var(--lift)]"
        style={{ background: "var(--sheen), var(--tile)" }}
      >
        <Spark className="size-[70px]" />
      </div>
      <h3 className="text-[length:var(--t-section)]">{empty.title}</h3>
      <p className="mt-2 text-[var(--muted-foreground)]">{empty.body}</p>
      {filter === "all" ? (
        <ShowMeHow href="/app/guides/how-the-quick-log-reads-a-sentence" className="mb-3" />
      ) : null}
      <div className="mt-4 mb-5">
        <Link href={empty.href} className="btn b-pri">
          {empty.action}
        </Link>
      </div>
    </div>
  );
}

export function TimelineScreen({
  items,
  serverNow,
  markSeen = true,
}: {
  items: TimelineItem[];
  serverNow: string;
  markSeen?: boolean;
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<TimelineFilter>("all");
  const [now, setNow] = React.useState<Date | null>(null);
  const initialUnseenRef = React.useRef<Set<string> | null>(null);
  if (initialUnseenRef.current === null) {
    initialUnseenRef.current = new Set(items.filter((item) => item.unseen).map((item) => item.id));
  }

  React.useEffect(() => {
    setNow(new Date());
  }, []);

  React.useEffect(() => {
    if (!markSeen || items.length === 0) return;
    let cancelled = false;
    void markTimelineSeen().then((result) => {
      if (!cancelled && result.ok) router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [items.length, markSeen, router]);

  /* Before the browser takes over, both server and client use UTC, so the first
     paint matches; afterwards everything is in the owner's own time zone. */
  const clock = now ?? new Date(serverNow);
  const timeZone = now ? undefined : "UTC";

  const filtered = React.useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.group === filter)),
    [items, filter],
  );
  const groups = React.useMemo(() => groupByDay(filtered, clock, timeZone), [filtered, clock, timeZone]);

  return (
    <div className="mx-auto w-full max-w-[960px]">
      <div
        role="group"
        aria-label="Show"
        className="mb-5 flex flex-wrap gap-2 pb-1 lg:mb-6"
      >
        {TIMELINE_FILTERS.map((f) => {
          const pressed = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={pressed}
              onClick={() => setFilter(f.key)}
              className={cn(
                "h-11 flex-none cursor-pointer rounded-[22px] border-[1.5px] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-none font-extrabold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                pressed
                  ? "border-[var(--text)] bg-[var(--text)] text-[var(--surface)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] hover:border-[var(--input)]",
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {groups.length === 0 ? (
        <EmptyTimeline filter={filter} />
      ) : (
        <div>
          {groups.map((group) => {
            const headingId = `tl-day-${group.key}`;
            return (
              <section key={group.key} aria-labelledby={headingId} className="mt-7 first:mt-0">
                <h3
                  id={headingId}
                  className="mb-2 flex items-baseline gap-2.5 text-[length:var(--base)]"
                >
                  {group.label}
                  <span className="num text-[length:var(--t-small)] font-normal text-[var(--muted-foreground)]">
                    {group.date}
                  </span>
                </h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <EventRow
                        item={item}
                        timeZone={timeZone}
                        showUnseen={Boolean(
                          item.unseen || initialUnseenRef.current?.has(item.id),
                        )}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
