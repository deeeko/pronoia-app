import Link from "next/link";
import { ArrowRight, ChevronRight, Mic, Siren } from "lucide-react";
import type { EssentialCounts, ProfileEssentials } from "@/components/app/essentials-summary";
import { Spark } from "@/components/card/spark";
import { Greeting, WeekBars } from "@/components/home/today";
import { Button } from "@/components/ui/button";
import { DataRow, NotAnswered } from "@/components/ui/data-row";
import { Tag } from "@/components/ui/tag";
import { bloodGroupLabel } from "@/lib/essentials";
import {
  allergiesValue,
  recordProgress,
  WEEK_TARGET_MINUTES,
  weekMinutes,
  type WeekSummary,
} from "@/lib/home";
import { GLOBAL_PACK, type RegionPack } from "@/lib/regions";

/*
 * Home, the dashboard (UI-BRIEF section 5, approved design 07-dashboard).
 * Phones: greeting, Log your day, This week, Your record, Emergency.
 * Laptops: two columns, Log your day and This week on the left, Your record and
 * Emergency on the right. Hidden until phase F (PHASE-B-DECISIONS 4): the
 * "Take a short look round" card. Saving a log and the week's numbers come in
 * phase D; until then the numbers are real zeros, never samples.
 */
export type HomeData = {
  firstName: string | null;
  essentials: ProfileEssentials;
  counts: EssentialCounts;
  severeAllergies: number;
  stepsCompleted: readonly string[];
  /** The first needed joining step not done yet, or null when joining is finished. */
  resume: { href: string; label: string } | null;
  pack: RegionPack;
  /** "Dec 2026", or null when no card has been made yet. */
  cardPrinted: string | null;
  week: WeekSummary;
};

const card = "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5";
const cardTitle = "text-[length:var(--t-card)] leading-[1.2]";

export function HomeDashboard(data: HomeData) {
  return (
    <div className="mx-auto w-full max-w-[960px]">
      <Greeting firstName={data.firstName} />

      {data.resume ? (
        <Link
          href={data.resume.href}
          className="mb-4 flex min-h-12 items-center justify-between gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors hover:border-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] lg:mb-5"
        >
          <span className="min-w-0">
            <b className="block font-[family-name:var(--fh)] font-extrabold">Pick up where you left off</b>
            <span className="block text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              {data.resume.label}
            </span>
          </span>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
        </Link>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-5">
        <div className="grid gap-4 lg:gap-5">
          <LogYourDay />
          <ThisWeek week={data.week} />
          {/* Phones have no Timeline in the bottom menu: a quiet link under This week.
              Laptops reach Timeline from the left rail. */}
          <Link
            href="/app/timeline"
            className="-mt-1 inline-flex min-h-11 items-center justify-self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 transition-colors hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] lg:hidden"
          >
            See your timeline
          </Link>
        </div>
        <div className="grid gap-4 lg:gap-5">
          <YourRecord {...data} />
          <EmergencyCard pack={data.pack} cardPrinted={data.cardPrinted} />
        </div>
      </div>
    </div>
  );
}

function LogYourDay() {
  return (
    <section className={card} aria-labelledby="qlogLabel">
      <label id="qlogLabel" htmlFor="qlog" className="mb-2.5 block font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
        Log your day
      </label>
      <div className="relative">
        <textarea
          id="qlog"
          aria-describedby="qlogSoon"
          className="block min-h-[104px] w-full resize-y rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] py-3.5 pr-16 pl-3.5 font-[family-name:var(--fb)] text-[length:var(--base)] leading-[1.45] text-[var(--primary)] outline-none focus:border-2 focus:border-[var(--primary)] focus:py-[13px] focus:pr-[63px] focus:pl-[13px]"
        />
        <button
          type="button"
          disabled
          aria-label="Say it instead"
          aria-describedby="qlogSoon"
          className="absolute top-2.5 right-2.5 flex size-11 items-center justify-center rounded-full bg-[var(--sea-tint)] text-[var(--primary)] disabled:cursor-not-allowed"
        >
          <Mic aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          <p>One sentence is enough. Anything it can&apos;t read, it shows back to you.</p>
          <p id="qlogSoon" className="mt-1 font-semibold">
            Logging opens soon.
          </p>
        </div>
        <Button type="button" disabled aria-describedby="qlogSoon">
          Log it
        </Button>
      </div>
    </section>
  );
}

function ThisWeek({ week }: { week: WeekSummary }) {
  const minutes = weekMinutes(week);
  const pct = Math.min(100, (minutes / WEEK_TARGET_MINUTES) * 100);
  const empty = minutes === 0 && week.meals === 0 && week.daysLogged === 0;

  return (
    <section className={card} aria-labelledby="weekH">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 id="weekH" className={cardTitle}>
          This week
        </h3>
        <Tag tone="daily">Daily</Tag>
      </div>
      <p className="leading-none">
        <span className="num text-[length:var(--t-section)] font-medium">{minutes}</span>
        <small className="ml-1.5 text-[length:var(--base)] text-[var(--muted-foreground)]">
          of <span className="num">{WEEK_TARGET_MINUTES}</span> active minutes
        </small>
      </p>
      <div
        role="progressbar"
        aria-label="Active minutes this week"
        aria-valuemin={0}
        aria-valuemax={WEEK_TARGET_MINUTES}
        aria-valuenow={Math.min(minutes, WEEK_TARGET_MINUTES)}
        aria-valuetext={`${minutes} of ${WEEK_TARGET_MINUTES} active minutes`}
        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
      >
        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
      </div>
      <WeekBars week={week} />
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3.5">
        <div>
          <b className="num block text-[length:var(--t-card)] leading-[1.1] font-medium">{week.meals}</b>
          <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">meals logged</span>
        </div>
        <div>
          <b className="num block text-[length:var(--t-card)] leading-[1.1] font-medium">{week.daysLogged}</b>
          <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            of <span className="num">7</span> days logged
          </span>
        </div>
      </div>
      {empty ? (
        <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Nothing logged this week yet. Your days show here once logging opens.
        </p>
      ) : null}
    </section>
  );
}

function listedValue(status: string, value: string) {
  if (status === "none") return "None";
  if (status === "listed") return value;
  return <NotAnswered />;
}

function YourRecord({ essentials, counts, severeAllergies, stepsCompleted }: HomeData) {
  const p = recordProgress(stepsCompleted);
  const blood =
    essentials.blood_group === "not_answered" ? (
      <NotAnswered />
    ) : essentials.blood_group === "not_known" ? (
      "I don't know"
    ) : (
      <span className="num font-medium">{bloodGroupLabel(essentials.blood_group)}</span>
    );

  return (
    <section className={card} aria-labelledby="recH">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 id="recH" className={cardTitle}>
          Your record
        </h3>
        <Tag tone="record">Record</Tag>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span>
          <span className="num">{p.done}</span> of <span className="num">{p.total}</span> steps
        </span>
        <span className="num text-[length:var(--t-small)]">{p.percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Your record"
        aria-valuemin={0}
        aria-valuemax={p.total}
        aria-valuenow={p.done}
        aria-valuetext={`${p.done} of ${p.total} steps, ${p.percent}%`}
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
      >
        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${p.percent}%` }} />
      </div>
      <div className="mt-2.5">
        <DataRow label="Blood group">{blood}</DataRow>
        <DataRow label="Allergies">
          {listedValue(essentials.allergies_status, allergiesValue(counts.allergies, severeAllergies))}
        </DataRow>
        <DataRow label="Medicines">
          {listedValue(essentials.medications_status, String(counts.medications))}
        </DataRow>
        <DataRow label="Conditions">
          {listedValue(essentials.conditions_status, String(counts.conditions))}
        </DataRow>
      </div>
      <Link
        href="/app/record"
        className="mt-3.5 flex min-h-12 items-center justify-between gap-3 rounded-[var(--r-btn)] bg-[var(--sea-tint)] px-3.5 py-3 font-[family-name:var(--fh)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <span className="min-w-0">{p.next ? `Next: ${p.next}` : "Open your record"}</span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
      </Link>
    </section>
  );
}

function EmergencyCard({ pack, cardPrinted }: { pack: RegionPack; cardPrinted: string | null }) {
  const place = pack.code === GLOBAL_PACK.code ? "Local number" : `Local number, ${pack.country}`;
  return (
    <section className={`${card} grid gap-3`} aria-label="Emergency">
      <Link
        href="/app/emergency"
        className="flex h-[72px] items-center justify-center gap-3 rounded-[var(--r-btn)] bg-[var(--emergency)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-section)] leading-none font-extrabold whitespace-nowrap text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <Siren aria-hidden="true" className="size-[30px]" />
        Emergency
      </Link>
      <div className="flex items-center justify-between gap-3">
        <span>{place}</span>
        <span className="num text-[length:var(--t-section)] leading-none font-medium">{pack.numbers.main}</span>
      </div>
      <p className="text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
        Starts first aid built on your record. No code and no sign-in, ever.
      </p>
      <Link
        href="/join/ready"
        className="flex items-center gap-3.5 rounded-[var(--r-card)] p-3 text-[var(--on-dark)] shadow-[0_10px_24px_-12px_var(--lift)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        style={{ background: "var(--sheen), var(--tile)" }}
      >
        <Spark className="size-[34px] shrink-0" />
        <span className="min-w-0">
          <b className="block font-[family-name:var(--fh)] font-extrabold">Your emergency card</b>
          <span className="block text-[length:var(--t-small)]">
            {cardPrinted ? `Printed ${cardPrinted}` : "Not made yet"}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="ml-auto size-5 shrink-0" />
      </Link>
    </section>
  );
}
