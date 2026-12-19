import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Tag } from "@/components/ui/tag";
import type { GuideFrameData, HowToGuide } from "@/lib/guides";

function ScreenFrame({ frame }: { frame: GuideFrameData }) {
  return (
    <div className="mt-3 max-w-[300px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--bg)] p-3">
      <div className="mb-2 flex items-center gap-1.5" aria-hidden="true">
        <span className="size-2 rounded-full bg-[var(--border)]" />
        <span className="size-2 rounded-full bg-[var(--border)]" />
        <span className="size-2 rounded-full bg-[var(--border)]" />
      </div>
      <div className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] p-3">
        <p className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
          {frame.title}
        </p>
        <ul className="mt-2 grid gap-1.5">
          {frame.lines.map((line) => (
            <li
              key={line}
              className="rounded-[6px] bg-[var(--bg)] px-2.5 py-1.5 text-[length:var(--t-small)] text-[var(--muted-foreground)]"
            >
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HowToGuideView({
  guide,
  sample = false,
}: {
  guide: HowToGuide;
  sample?: boolean;
}) {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4">
      <Link
        href="/app/guides"
        className="inline-flex min-h-11 items-center self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Guides
      </Link>

      <section
        aria-labelledby="howToTitle"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
              How to use Pronoia
            </p>
            <h2 id="howToTitle" className="mt-1 text-[length:var(--t-section)]">
              {guide.title}
            </h2>
          </div>
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
        </div>
        <p className="mt-2 text-[var(--muted-foreground)]">{guide.summary}</p>

        <ol className="mt-5 grid gap-4">
          {guide.steps.map((step, index) => (
            <li
              key={step.title}
              className="grid grid-cols-[36px_minmax(0,1fr)] gap-3 border-t border-[var(--border)] pt-4 first:border-t-0 first:pt-0"
            >
              <span className="num flex size-9 items-center justify-center rounded-full bg-[var(--leaf-tint)] text-[length:var(--t-small)] font-medium text-[var(--primary)]">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                  {step.title}
                </h3>
                <p className="mt-1 leading-[1.55]">{step.text}</p>
                {step.frame ? <ScreenFrame frame={step.frame} /> : null}
              </div>
            </li>
          ))}
        </ol>

        <Link
          href={guide.link.href}
          className="mt-5 flex min-h-12 items-center justify-between gap-3 rounded-[var(--r-btn)] bg-[var(--primary)] px-4 py-3 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <span>{guide.link.label}</span>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
        </Link>
        {guide.relatedLinks?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {guide.relatedLinks.map((related) => (
              <Link
                key={related.href}
                href={related.href}
                className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {related.label}
              </Link>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
