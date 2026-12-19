"use client";

import * as React from "react";
import { ProfilePhotoAvatar } from "@/components/ui/profile-photo-picker";
import { greetingFor, shortDate, weekdayIndex, WEEK_TARGET_MINUTES, type WeekSummary } from "@/lib/home";
import { cn } from "@/lib/utils";

/*
 * The parts of Home that depend on the owner's own clock: the greeting, today's
 * date and today's bar. The server cannot know the time zone, so these are set
 * once the page is in the browser.
 */
function useNow(): Date | null {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}

export function Greeting({
  firstName,
  photoUrl,
}: {
  firstName: string | null;
  photoUrl: string | null;
}) {
  const now = useNow();
  const hello = now ? greetingFor(now) : "Hello";
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex min-w-0 items-center gap-3">
        <ProfilePhotoAvatar photoUrl={photoUrl} name={firstName} size="sm" />
        <h2 className="min-w-0 text-[length:var(--t-title)] leading-[1.12] [overflow-wrap:anywhere]">
          {firstName ? `${hello}, ${firstName}` : hello}
        </h2>
      </div>
      <time
        className="num min-h-[1.4em] text-[length:var(--t-small)] text-[var(--muted-foreground)]"
        dateTime={now ? now.toISOString().slice(0, 10) : undefined}
      >
        {now ? shortDate(now) : ""}
      </time>
    </div>
  );
}

const DAYS = [
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
  ["S", "Sunday"],
] as const;

/* Mon–Sun bars, with a leaf dot over today. Heights are shares of the best day. */
export function WeekBars({ week }: { week: WeekSummary }) {
  const now = useNow();
  const today = now ? weekdayIndex(now) : -1;
  const most = Math.max(...week.minutesByDay, WEEK_TARGET_MINUTES / 5);

  return (
    <>
      <div aria-hidden="true" className="mt-[18px] grid h-[92px] grid-cols-7 items-end gap-2">
        {week.minutesByDay.map((m, i) => (
          <div key={i} className="flex h-full flex-col items-center justify-end gap-1.5">
            <i
              className={cn(
                "relative block min-h-[3px] w-full max-w-7 rounded-t-[4px]",
                m > 0 ? "bg-[var(--primary)]" : "bg-[var(--border)]",
              )}
              style={{ height: `${(m / most) * 100}%` }}
            >
              {i === today ? (
                <span className="absolute -top-3 left-1/2 size-[9px] -translate-x-1/2 rounded-full bg-[var(--highlight)] shadow-[0_0_0_2px_var(--surface)]" />
              ) : null}
            </i>
            <span
              className={cn(
                "num text-[12px] leading-none font-medium",
                i === today ? "text-[var(--primary)]" : "text-[var(--muted-foreground)]",
              )}
            >
              {DAYS[i][0]}
            </span>
          </div>
        ))}
      </div>
      <ul className="sr-only">
        {week.minutesByDay.map((m, i) => (
          <li key={i}>
            {DAYS[i][1]}
            {i === today ? ", today" : ""}: {m} active minutes
          </li>
        ))}
      </ul>
    </>
  );
}
