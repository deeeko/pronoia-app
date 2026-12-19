import { Skeleton } from "@/components/ui/skeleton";

const card =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";

export default function AppHomeLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto w-full max-w-[960px]"
    >
      <span className="sr-only">Loading your home screen</span>

      <div className="mb-4 flex items-center gap-3">
        <Skeleton className="size-12 shrink-0 rounded-full" />
        <div className="grid gap-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-5">
        <div className="grid gap-4 lg:gap-5">
          <section className={card}>
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-24 w-full" />
            <Skeleton className="mt-3 h-12 w-full" />
          </section>

          <section className={card}>
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="grid gap-2">
                  <Skeleton className="h-6 w-12" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
            <Skeleton className="mt-4 h-2 w-full rounded-full" />
          </section>
        </div>

        <div className="grid gap-4 lg:gap-5">
          <section className={card} aria-label="Your record">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-10" />
            </div>
            <Skeleton className="mt-2 h-1.5 w-full rounded-full" />
            <Skeleton className="mt-4 h-11 w-full" />
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-[var(--border)] pt-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="grid gap-1.5">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </section>

          <section className={card}>
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-11 w-full" />
            <Skeleton className="mt-3 h-11 w-full" />
          </section>
        </div>
      </div>
    </div>
  );
}
