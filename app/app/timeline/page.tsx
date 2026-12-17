import Link from "next/link";
import { EmptyState } from "@/components/ui/states";
import { createClient } from "@/lib/supabase/server";

type TimelineRow = { id: string; at: string; kind: string; summary: string | null };

const KIND_LABEL: Record<string, string> = {
  consent: "Consent",
  profile: "Profile",
};

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default async function TimelinePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("timeline_events")
    .select("id, at, kind, summary")
    .order("at", { ascending: false })
    .limit(50);
  const events = (data as TimelineRow[] | null) ?? [];

  if (events.length === 0) {
    return (
      <EmptyState
        title="Timeline"
        line="Nothing on your timeline yet."
        action={
          <Link className="btn" href="/app">
            Back to Home
          </Link>
        }
      />
    );
  }

  return (
    <section
      aria-labelledby="tlH"
      className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] px-4 sm:px-5"
    >
      <h2 id="tlH" className="sr-only">
        Timeline
      </h2>
      <ul className="divide-y divide-[var(--border)]">
        {events.map((event) => (
          <li key={event.id} className="flex items-baseline justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p className="font-bold">{event.summary ?? KIND_LABEL[event.kind] ?? event.kind}</p>
              <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                {KIND_LABEL[event.kind] ?? event.kind}
              </p>
            </div>
            <time
              dateTime={event.at}
              className="shrink-0 font-[var(--fm)] text-[length:var(--t-small)] font-medium text-[var(--primary)] [font-feature-settings:'tnum'_1,'zero'_1] tabular-nums"
            >
              {formatWhen(event.at)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
