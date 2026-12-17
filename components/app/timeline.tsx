"use client";

import * as React from "react";
import Link from "next/link";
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
  lab: FlaskConical,
  scan: ScanLine,
};

const TONES: Record<Exclude<TimelineTone, "card">, string> = {
  daily: "bg-[var(--leaf-tint)] text-[var(--primary)]",
  record: "bg-[var(--sea-tint)] text-[var(--primary)]",
  emergency: "bg-[var(--red-tint)] text-[var(--emergency)]",
};

function EventRow({ item, timeZone }: { item: TimelineItem; timeZone?: string }) {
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
        <b className="block font-[family-name:var(--fh)] text-[length:var(--base)] leading-[1.25] font-extrabold">
          {item.title}
        </b>
        <span className="mt-0.5 block text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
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

function EmptyTimeline() {
  return (
    <div className="mx-auto mt-6 max-w-[420px] px-4 py-12 text-center">
      <div
        aria-hidden="true"
        className="tl-art mx-auto mb-5 flex size-[120px] items-center justify-center rounded-[28px] shadow-[0_18px_32px_-16px_var(--lift)]"
        style={{ background: "var(--sheen), var(--tile)" }}
      >
        <Spark className="size-[70px]" />
      </div>
      <h3 className="text-[length:var(--t-section)]">Nothing here yet</h3>
      <p className="mt-2 mb-5 text-[var(--muted-foreground)]">
        Everything you log, save or scan shows up here, newest first.
      </p>
      <Link href="/app" className="btn b-pri">
        Log your first day
      </Link>
    </div>
  );
}

export function TimelineScreen({ items, serverNow }: { items: TimelineItem[]; serverNow: string }) {
  const [filter, setFilter] = React.useState<TimelineFilter>("all");
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
  }, []);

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
        className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:mb-6 lg:px-0 [&::-webkit-scrollbar]:hidden"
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
        <EmptyTimeline />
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
                      <EventRow item={item} timeZone={timeZone} />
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
