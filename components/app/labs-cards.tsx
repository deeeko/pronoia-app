import { Tag } from "@/components/ui/tag";
import type { BiologicalAgeResult, FitnessAgeResult } from "@/engine/labs";

const CARD =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";

function ageNumber(value: number): string {
  return value.toFixed(1);
}

export function BiologicalAgeCard({ result }: { result: BiologicalAgeResult }) {
  return (
    <section aria-labelledby="bioAgeH" className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="bioAgeH" className="text-[length:var(--t-card)]">
          Biological age
        </h2>
        {result.status === "ok" && result.word ? <Tag tone="record">{result.word}</Tag> : null}
      </div>

      {result.status !== "ok" ? (
        <div className="mt-3 grid gap-1">
          <p className="font-[family-name:var(--fh)] font-extrabold">Not enough inputs yet.</p>
          <p className="text-[length:var(--t-small)] leading-[1.45] text-[var(--muted-foreground)]">
            {result.reason}
          </p>
        </div>
      ) : (
        <>
          <p className="mt-3 font-[family-name:var(--fh)] text-[length:var(--t-section)] leading-[1.2] font-extrabold">
            <span className="num font-[family-name:var(--fm)] font-medium">
              {ageNumber(result.estimate)}
            </span>
            , give or take{" "}
            <span className="num font-[family-name:var(--fm)] font-medium">
              {ageNumber(1.96 * result.uncertainty)}
            </span>{" "}
            years
          </p>
          <p className="mt-2 text-[length:var(--t-small)] leading-[1.45] text-[var(--muted-foreground)]">
            Range:{" "}
            <span className="num font-[family-name:var(--fm)] font-medium text-[var(--primary)]">
              {ageNumber(result.range.low)}
            </span>{" "}
            to{" "}
            <span className="num font-[family-name:var(--fm)] font-medium text-[var(--primary)]">
              {ageNumber(result.range.high)}
            </span>{" "}
            years.
          </p>
          <p className="mt-3 text-[length:var(--t-small)] leading-[1.5] text-[var(--primary)]">
            This is an estimate from nine blood markers and your age. It is not a diagnosis. Blood
            values vary from day to day, so the range matters more than the number.
          </p>
          <p className="mt-2 text-[length:var(--t-small)] leading-[1.45] text-[var(--muted-foreground)]">
            It uses your latest value for each marker. Trends are not shown yet.
          </p>
        </>
      )}
    </section>
  );
}

export function FitnessAgeCard({ result }: { result: FitnessAgeResult }) {
  return (
    <section aria-labelledby="fitAgeH" className={CARD}>
      <h2 id="fitAgeH" className="text-[length:var(--t-card)]">
        Fitness age
      </h2>

      {result.status !== "ok" ? (
        <div className="mt-3 grid gap-1">
          <p className="font-[family-name:var(--fh)] font-extrabold">Not enough inputs yet.</p>
          <p className="text-[length:var(--t-small)] leading-[1.45] text-[var(--muted-foreground)]">
            {result.reason}
          </p>
        </div>
      ) : (
        <>
          <p className="mt-3 font-[family-name:var(--fh)] text-[length:var(--t-section)] leading-[1.2] font-extrabold">
            {result.phrase}
          </p>
          <p className="mt-3 text-[length:var(--t-small)] leading-[1.5] text-[var(--primary)]">
            Compared with people of the same age and sex. The estimate is rough, so it is shown in
            words, not as a number.
          </p>
        </>
      )}
    </section>
  );
}
