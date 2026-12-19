import { Skeleton } from "@/components/ui/skeleton";

const card =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5";

const SETTINGS_CARDS = [
  { title: 112, rows: 4 },
  { title: 160, rows: 8 },
  { title: 96, rows: 4 },
  { title: 168, rows: 4 },
] as const;

function SettingsRowSkeleton() {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 border-b border-[var(--border)] py-2.5 last:border-b-0">
      <Skeleton className="h-4 w-28 max-w-[55%]" />
      <div className="flex shrink-0 items-center gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="size-5 rounded-full" />
      </div>
    </div>
  );
}

export default function SettingsLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto grid w-full max-w-[960px] gap-4 lg:gap-5"
    >
      <span className="sr-only">Loading settings</span>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="mt-3 flex items-center gap-4">
          <Skeleton className="size-20 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </div>
        </div>
        <div className="mt-4 grid gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-48 max-w-full" />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
        {SETTINGS_CARDS.map((item, index) => (
          <section key={index} className={card}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Skeleton className="h-6" style={{ width: item.title }} />
            </div>
            <div>
              {Array.from({ length: item.rows }).map((_, row) => (
                <SettingsRowSkeleton key={row} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
