import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FIRST_AID_GUIDES, HOW_TO_GUIDES } from "@/lib/guides";

function GuideRow({
  href,
  title,
  summary,
}: {
  href: string;
  title: string;
  summary: string;
}) {
  return (
    <Link
      href={href}
      className="-mx-2 flex min-h-12 items-center justify-between gap-3 rounded-[var(--r-btn)] border-b border-[var(--border)] px-2 py-2.5 last:border-b-0 hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
    >
      <span className="min-w-0">
        <b className="block font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          {title}
        </b>
        <span className="mt-0.5 block text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          {summary}
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-[var(--muted-foreground)]"
      />
    </Link>
  );
}

export default function GuidesPage() {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Read first aid calmly ahead of time, or see how the app works.
      </p>

      <section
        aria-labelledby="firstAidGuidesH"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="firstAidGuidesH"
            className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold"
          >
            First aid
          </h2>
          <Link
            href="/app/guides/first-aid"
            className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            All first-aid guides
          </Link>
        </div>
        <div>
          {FIRST_AID_GUIDES.map((guide) => (
            <GuideRow
              key={guide.key}
              href={`/app/guides/first-aid/${guide.key}`}
              title={guide.title}
              summary={guide.summary}
            />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="howToGuidesH"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2
          id="howToGuidesH"
          className="mb-2 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold"
        >
          How to use Pronoia
        </h2>
        <div>
          {HOW_TO_GUIDES.map((guide) => (
            <GuideRow
              key={guide.key}
              href={`/app/guides/${guide.key}`}
              title={guide.title}
              summary={guide.summary}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
