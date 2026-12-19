import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FIRST_AID_GUIDES } from "@/lib/guides";

export default function FirstAidGuidesPage() {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4">
      <Link
        href="/app/guides"
        className="inline-flex min-h-11 items-center self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Guides
      </Link>

      <section
        aria-labelledby="firstAidListH"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2
          id="firstAidListH"
          className="font-[family-name:var(--fh)] text-[length:var(--t-section)] font-extrabold"
        >
          First-aid guides
        </h2>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Read these calmly ahead of time. In an emergency, press the red Emergency button.
        </p>
        <div className="mt-3">
          {FIRST_AID_GUIDES.map((guide) => (
            <Link
              key={guide.key}
              href={`/app/guides/first-aid/${guide.key}`}
              className="-mx-2 flex min-h-12 items-center justify-between gap-3 rounded-[var(--r-btn)] border-b border-[var(--border)] px-2 py-2.5 last:border-b-0 hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <span className="min-w-0">
                <b className="block font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                  {guide.title}
                </b>
                <span className="mt-0.5 block text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
                  {guide.summary}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-5 shrink-0 text-[var(--muted-foreground)]"
              />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
