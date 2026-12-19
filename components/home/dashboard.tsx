import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Siren } from "lucide-react";
import type { EssentialCounts, ProfileEssentials } from "@/components/app/essentials-summary";
import { QuickLog } from "@/components/app/quick-log";
import { CardOutOfDateNotice } from "@/components/card/card-out-of-date-notice";
import { Spark } from "@/components/card/spark";
import { InstallPromptCard } from "@/components/install/install-guide";
import { SeenButton } from "@/components/home/seen-button";
import { ShortLookCard } from "@/components/home/short-look-card";
import { Greeting } from "@/components/home/today";
import { NotAnswered } from "@/components/ui/data-row";
import { Tag } from "@/components/ui/tag";
import type { RecentAccess } from "@/lib/data/privacy";
import { bloodGroupLabel } from "@/lib/essentials";
import type { CustomFood } from "@/lib/meals";
import {
  allergiesValue,
  recordProgress,
  WEEK_TARGET_MINUTES,
  weekMinutes,
  type WeekSummary,
} from "@/lib/home";
import { GLOBAL_PACK, type RegionPack } from "@/lib/regions";
import { unreadBadgeLabel } from "@/lib/unread";

/*
 * Home, the dashboard (UI-BRIEF section 5, approved design 07-dashboard).
 * Phones: greeting, Log your day, This week, Your record, Emergency.
 * Laptops: two columns, Log your day and This week on the left, Your record and
 * Emergency on the right. Log your day is the main action; Your record is
 * compact status; This week is short context. The "Take a short look round"
 * card shows until the owner opens a guide or dismisses it. The quick log and
 * This week use the owner's real logs, never samples.
 */
export type HomeData = {
  firstName: string | null;
  photoUrl: string | null;
  essentials: ProfileEssentials;
  counts: EssentialCounts;
  severeAllergies: number;
  stepsCompleted: readonly string[];
  /** The first needed joining step not done yet, or null when joining is finished. */
  resume: { href: string; label: string } | null;
  pack: RegionPack;
  /** "Dec 2026", or null when no card has been made yet. */
  cardPrinted: string | null;
  /** "Dec 2026", from the latest profile/essentials update. */
  cardLastUpdated: string | null;
  /** True when the record changed after the card was made. */
  cardOutOfDate: boolean;
  week: WeekSummary;
  /** The owner's weight in kg from body_metrics, or null when not answered. */
  weightKg: number | null;
  /** The owner's own foods, for the quick log reader. */
  customFoods?: readonly CustomFood[];
  /** The owner's chosen language for voice typing. */
  language?: string;
  /** False when spoken replies are off in settings. */
  soundEnabled?: boolean;
  /** The most recent unseen card or responder open, if any. */
  recentAccess?: RecentAccess | null;
  /** Unseen timeline events for the Home link. */
  timelineUnread?: number;
};

const card = "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const cardTitle = "text-[length:var(--t-card)] leading-[1.2]";

function accessTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function HomeDashboard(data: HomeData) {
  return (
    <div className="mx-auto w-full max-w-[960px]">
      <Greeting firstName={data.firstName} photoUrl={data.photoUrl} />

      {data.recentAccess ? (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          <p>
            {data.recentAccess.source === "responder"
              ? "Someone opened your record"
              : "Someone opened your emergency card"}{" "}
            at <span className="num">{accessTime(data.recentAccess.at)}</span>.{" "}
            <Link
              href="/app/settings/privacy#access-log"
              className="font-bold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              Settings &gt; Privacy
            </Link>
          </p>
          <SeenButton />
        </div>
      ) : null}

      {data.cardOutOfDate ? <CardOutOfDateNotice className="mb-4" /> : null}

      <ShortLookCard />
      <InstallPromptCard />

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
          <QuickLog
            weightKg={data.weightKg}
            customFoods={data.customFoods ?? []}
            language={data.language}
            soundEnabled={data.soundEnabled ?? true}
            prominent
          />
          <ThisWeek week={data.week} />
          {/* Phones have no Timeline in the bottom menu: a quiet link under This week.
              Laptops reach Timeline from the left rail. */}
          <Link
            href="/app/timeline"
            aria-label={
              (data.timelineUnread ?? 0) > 0
                ? `See your timeline, ${unreadBadgeLabel(data.timelineUnread ?? 0)}`
                : undefined
            }
            className="-mt-1 inline-flex min-h-11 items-center gap-2 justify-self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 transition-colors hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] lg:hidden"
          >
            See your timeline
            {(data.timelineUnread ?? 0) > 0 ? (
              <span
                aria-hidden="true"
                className="num inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--highlight)] px-1.5 text-[11px] leading-none font-extrabold text-[var(--primary)] no-underline"
              >
                {(data.timelineUnread ?? 0) > 99 ? "99+" : data.timelineUnread}
              </span>
            ) : null}
          </Link>
        </div>
        <div className="grid gap-4 lg:gap-5">
          <YourRecord {...data} />
          <EmergencyCard
            pack={data.pack}
            cardPrinted={data.cardPrinted}
            cardLastUpdated={data.cardLastUpdated}
          />
        </div>
      </div>
    </div>
  );
}

function ThisWeek({ week }: { week: WeekSummary }) {
  const minutes = weekMinutes(week);
  const pct = Math.min(100, (minutes / WEEK_TARGET_MINUTES) * 100);
  const empty = minutes === 0 && week.meals === 0 && week.daysLogged === 0;

  return (
    <section className={card} aria-labelledby="weekH">
      <div className="flex items-center justify-between gap-3">
        <h3 id="weekH" className={cardTitle}>
          This week
        </h3>
        <Tag tone="daily">Daily</Tag>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="min-w-0">
          <b className="num block text-[length:var(--t-card)] leading-none font-medium">{minutes}</b>
          <span className="mt-1 block text-[length:var(--t-small)] leading-[1.25] text-[var(--muted-foreground)]">
            of <span className="num">{WEEK_TARGET_MINUTES}</span> active minutes
          </span>
        </div>
        <div className="min-w-0">
          <b className="num block text-[length:var(--t-card)] leading-none font-medium">{week.meals}</b>
          <span className="mt-1 block text-[length:var(--t-small)] leading-[1.25] text-[var(--muted-foreground)]">
            meals logged
          </span>
        </div>
        <div className="min-w-0">
          <b className="num block text-[length:var(--t-card)] leading-none font-medium">{week.daysLogged}</b>
          <span className="mt-1 block text-[length:var(--t-small)] leading-[1.25] text-[var(--muted-foreground)]">
            of <span className="num">7</span> days logged
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Active minutes this week"
        aria-valuemin={0}
        aria-valuemax={WEEK_TARGET_MINUTES}
        aria-valuenow={Math.min(minutes, WEEK_TARGET_MINUTES)}
        aria-valuetext={`${minutes} of ${WEEK_TARGET_MINUTES} active minutes`}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
      >
        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
      </div>

      {empty ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Nothing logged this week yet.
          </p>
          <Link
            href="/app/daily"
            className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] px-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Open Daily
          </Link>
        </div>
      ) : null}
    </section>
  );
}

function listedValue(status: string, value: string) {
  if (status === "none") return "None";
  if (status === "listed") return value;
  return <NotAnswered />;
}

function pregnancyValue(value: string) {
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  return <NotAnswered />;
}

function EssentialSummaryItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[length:var(--t-small)] leading-[1.3] text-[var(--muted-foreground)]">
        {label}
      </dt>
      <dd className="mt-0.5 text-[length:var(--t-small)] leading-[1.3] font-bold break-words text-[var(--primary)]">
        {children}
      </dd>
    </div>
  );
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
      <div className="flex items-center justify-between gap-3">
        <h3 id="recH" className={cardTitle}>
          Your record
        </h3>
        <Tag tone="record">Record</Tag>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3">
        <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          <span className="num font-medium text-[var(--primary)]">{p.done}</span> of{" "}
          <span className="num">{p.total}</span> steps
        </span>
        <span className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          {p.percent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Your record"
        aria-valuemin={0}
        aria-valuemax={p.total}
        aria-valuenow={p.done}
        aria-valuetext={`${p.done} of ${p.total} steps, ${p.percent}%`}
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]"
      >
        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${p.percent}%` }} />
      </div>

      <Link
        href="/app/record"
        className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-[var(--r-btn)] bg-[var(--sea-tint)] px-3 py-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <span className="min-w-0">{p.next ? `Next: ${p.next}` : "Open your record"}</span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-[var(--border)] pt-3">
        <EssentialSummaryItem label="Blood group">{blood}</EssentialSummaryItem>
        <EssentialSummaryItem label="Allergies">
          {listedValue(essentials.allergies_status, allergiesValue(counts.allergies, severeAllergies))}
        </EssentialSummaryItem>
        <EssentialSummaryItem label="Medicines">
          {listedValue(essentials.medications_status, String(counts.medications))}
        </EssentialSummaryItem>
        <EssentialSummaryItem label="Conditions">
          {listedValue(essentials.conditions_status, String(counts.conditions))}
        </EssentialSummaryItem>
        <EssentialSummaryItem label="Implants and devices">
          {listedValue(essentials.devices_status, String(counts.devices))}
        </EssentialSummaryItem>
        <EssentialSummaryItem label="Pregnancy">
          {pregnancyValue(essentials.pregnancy)}
        </EssentialSummaryItem>
      </dl>
    </section>
  );
}

function EmergencyCard({
  pack,
  cardPrinted,
  cardLastUpdated,
}: {
  pack: RegionPack;
  cardPrinted: string | null;
  cardLastUpdated: string | null;
}) {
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
        href="/app/card"
        className="flex items-center gap-3.5 rounded-[var(--r-card)] p-3 text-[var(--on-dark)] shadow-[0_10px_24px_-12px_var(--lift)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        style={{ background: "var(--sheen), var(--tile)" }}
      >
        <Spark className="size-[34px] shrink-0" />
        <span className="min-w-0">
          <b className="block font-[family-name:var(--fh)] font-extrabold">Your emergency card</b>
          <span className="block text-[length:var(--t-small)]">
            {cardPrinted ? `Printed ${cardPrinted}` : "Not made yet"}
          </span>
          {cardPrinted && cardLastUpdated ? (
            <span className="block text-[length:var(--t-small)]">Last updated {cardLastUpdated}</span>
          ) : null}
        </span>
        <ChevronRight aria-hidden="true" className="ml-auto size-5 shrink-0" />
      </Link>
    </section>
  );
}
