"use client";

import * as React from "react";
import { careClock } from "@/engine/emergency";

export function CareClock({
  startedAt,
  travelMinutes,
}: {
  startedAt: number | null;
  travelMinutes: number | null;
}) {
  const [now, setNow] = React.useState<number | null>(null);

  React.useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const elapsed = startedAt && now ? Math.max(0, Math.floor((now - startedAt) / 60000)) : 0;
  const result = careClock(elapsed, travelMinutes ?? 0);

  return (
    <section
      aria-label="Care clock"
      className="mx-auto w-full max-w-[640px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
        Care clock
      </p>
      {result.overHour ? (
        <>
          <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-card)] font-medium">
            {result.totalMinutes} minutes
          </p>
          <p className="mt-1 font-bold">{result.label}</p>
        </>
      ) : (
        <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-card)] font-medium">
          {result.label}
        </p>
      )}
      {travelMinutes && travelMinutes > 0 ? (
        <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Includes about {travelMinutes} minutes travel.
        </p>
      ) : null}
    </section>
  );
}
