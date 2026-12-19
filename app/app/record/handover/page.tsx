import Link from "next/link";
import { NotAnswered } from "@/components/ui/data-row";
import { PrintButton } from "@/components/ui/print-button";
import { HANDOVER_NOT_ANSWERED } from "@/engine/handover";
import { getMyHandoverModel } from "@/lib/data/handover";

const MONO_LABELS = new Set(["Date of birth", "Age", "Printed", "Height", "Weight", "Waist"]);

export default async function HandoverPage() {
  const model = await getMyHandoverModel();

  return (
    <div className="handover-page mx-auto w-full max-w-[820px]">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/record"
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Back to your record
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/app/record/mail"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--primary)] bg-transparent px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--sea-tint)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Send my record to my doctor
          </Link>
          <PrintButton />
        </div>
      </div>

      <article
        aria-labelledby="handoverTitle"
        className="handover-sheet rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--primary)] sm:p-8"
      >
        <header className="border-b-2 border-[var(--text)] pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold tracking-wide text-[var(--muted-foreground)] uppercase">
                Pronoia
              </p>
              <h1
                id="handoverTitle"
                className="mt-1 font-[family-name:var(--fh)] text-[length:var(--t-section)] leading-tight font-extrabold"
              >
                {model.title}
              </h1>
            </div>
            <div className="text-right">
              <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                In an emergency call
              </p>
              <p className="num mt-1 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
                {model.localNumber}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
              {model.identity.name}
            </p>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Printed <span className="num">{model.printedAt}</span>
            </p>
          </div>
        </header>

        <div className="mt-4 grid gap-4">
          {model.sections.map((section) => (
            <section key={section.key} aria-labelledby={`handover-${section.key}`}>
              <h2
                id={`handover-${section.key}`}
                className="border-b border-[var(--border)] pb-1 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold"
              >
                {section.title}
              </h2>
              <dl className="mt-1">
                {section.rows.map((row) => {
                  const mono = MONO_LABELS.has(row.label);
                  return (
                    <div
                      key={row.label}
                      className="grid grid-cols-[minmax(96px,30%)_minmax(0,1fr)] gap-x-3 border-b border-[var(--border)] py-1.5 last:border-b-0"
                    >
                      <dt className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                        {row.label}
                      </dt>
                      <dd
                        className={
                          mono
                            ? "num break-words font-[family-name:var(--fm)] font-medium [font-feature-settings:'tnum'_1] tabular-nums"
                            : "break-words font-bold"
                        }
                      >
                        {row.value === HANDOVER_NOT_ANSWERED ? <NotAnswered /> : row.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--text)] pt-3">
          <p className="text-[length:var(--t-small)] font-bold">{model.disclaimer}</p>
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Pronoia handover
          </p>
        </footer>
      </article>
    </div>
  );
}
