import { Skeleton } from "@/components/ui/skeleton";
import { FIRST_AID_GUIDES, HOW_TO_GUIDES } from "@/lib/guides";

const card =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";

function GuideRowSkeleton() {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 border-b border-[var(--border)] px-2 py-2.5 last:border-b-0">
      <div className="grid min-w-0 flex-1 gap-2">
        <Skeleton className="h-5 w-2/3 max-w-[260px]" />
        <Skeleton className="h-4 w-full max-w-[420px]" />
      </div>
      <Skeleton className="size-5 shrink-0 rounded-full" />
    </div>
  );
}

export default function GuidesLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5"
    >
      <span className="sr-only">Loading guides</span>
      <Skeleton className="h-5 w-3/4 max-w-[420px]" />

      <section className={card}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-5 w-32" />
        </div>
        <div>
          {Array.from({ length: FIRST_AID_GUIDES.length }).map((_, item) => (
            <GuideRowSkeleton key={item} />
          ))}
        </div>
      </section>

      <section className={card}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-6 w-40" />
        </div>
        <div>
          {Array.from({ length: HOW_TO_GUIDES.length }).map((_, item) => (
            <GuideRowSkeleton key={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
