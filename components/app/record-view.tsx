import Link from "next/link";
import { DataRow, NotAnswered } from "@/components/ui/data-row";
import { Tag } from "@/components/ui/tag";
import { ProfilePhotoAvatar } from "@/components/ui/profile-photo-picker";
import { ShowMeHow } from "@/components/guides/show-me-how";
import { bloodGroupLabel, type EssentialsInitial, type EssentialStatus } from "@/lib/essentials";
import {
  heightTexts,
  formatTrim,
  waistText,
  waistUnit,
  weightText,
  type InitialBody,
} from "@/lib/body";
import {
  SHARE_KEYS,
  SHARE_LABELS,
  type SharingChoices,
} from "@/lib/card";

const CARD =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const OUTLINE_LINK =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--primary)] bg-transparent px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--sea-tint)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

export type RecordViewData = {
  fullName: string | null;
  dateOfBirth: string | null;
  photoUrl: string | null;
  sex: string | null;
  body: InitialBody;
  essentials: EssentialsInitial;
  sharing: SharingChoices;
  cardPrinted: string | null;
  labCount: number;
};

const COMING_LATER = [
  {
    title: "Lifestyle",
    note: "Smoking, alcohol, activity, diet and sleep will go here.",
  },
  {
    title: "Family history",
    note: "Conditions in your family will go here.",
  },
] as const;

function formatDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function sexText(value: string | null | undefined): string | null {
  if (value === "female") return "Female";
  if (value === "male") return "Male";
  if (value === "intersex") return "Intersex";
  return null;
}

function bloodGroupText(value: string): string | null {
  if (value === "not_answered") return null;
  if (value === "not_known") return "I don't know";
  return bloodGroupLabel(value);
}

function pregnancyText(value: string): string | null {
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  return null;
}

function listSummary(status: EssentialStatus, count: number): string {
  if (status === "none") return "None";
  if (status === "listed") return `${count} listed`;
  return "Not answered";
}

function listDetail(
  status: EssentialStatus,
  names: string[],
): React.ReactNode {
  if (status === "none") return "None";
  if (status === "not_answered") return <NotAnswered />;
  if (names.length === 0) return "Listed";
  return <span className="break-words [overflow-wrap:anywhere]">{names.join(", ")}</span>;
}

function heightDisplay(body: InitialBody): string | null {
  if (body.heightCm === null) return null;
  if (body.heightUnit === "cm") return `${formatTrim(body.heightCm, 1)} cm`;
  const texts = heightTexts(body.heightCm, "ft_in");
  return `${texts.feet} ft ${texts.inches} in`;
}

function weightDisplay(body: InitialBody): string | null {
  if (body.weightKg === null) return null;
  return `${weightText(body.weightKg, body.weightUnit)} ${body.weightUnit}`;
}

function waistDisplay(body: InitialBody): string | null {
  if (body.waistCm === null) return null;
  return `${waistText(body.waistCm, body.heightUnit)} ${waistUnit(body.heightUnit)}`;
}

function SectionCard({
  id,
  title,
  summary,
  editHref,
  actionLabel = "Edit",
  children,
}: {
  id: string;
  title: string;
  summary: string;
  editHref: string;
  actionLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-[length:var(--t-card)]">
            {title}
          </h2>
          <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)] [overflow-wrap:anywhere]">
            {summary}
          </p>
        </div>
        <Link
          href={editHref}
          aria-label={actionLabel === "Edit" ? `Edit ${title}` : actionLabel}
          className={OUTLINE_LINK}
        >
          {actionLabel}
        </Link>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function RecordView({
  data,
  sample = false,
}: {
  data: RecordViewData;
  sample?: boolean;
}) {
  const counts = {
    allergies: data.essentials.items.allergies.length,
    medications: data.essentials.items.medications.length,
    conditions: data.essentials.items.conditions.length,
    devices: data.essentials.items.devices.length,
  };

  const name = data.fullName?.trim() || null;
  const dob = formatDateOnly(data.dateOfBirth);
  const sex = sexText(data.sex);
  const blood = bloodGroupText(data.essentials.bloodGroup);
  const pregnancy = pregnancyText(data.essentials.pregnancy);
  const height = heightDisplay(data.body);
  const weight = weightDisplay(data.body);
  const waist = waistDisplay(data.body);
  const shownCount = SHARE_KEYS.filter((key) => data.sharing[key]).length;

  const whoSummary = [
    name ?? "Name not answered",
    dob ?? "Date of birth not answered",
    sex ?? "Sex not answered",
  ].join(" · ");

  const bodySummary = [
    `Height ${height ?? "not answered"}`,
    `Weight ${weight ?? "not answered"}`,
    `Waist ${waist ?? "not answered"}`,
  ].join(" · ");

  const essentialsSummary = [
    `Blood group ${blood ?? "not answered"}`,
    `Allergies ${listSummary(data.essentials.status.allergies, counts.allergies)}`,
    `Medicines ${listSummary(data.essentials.status.medications, counts.medications)}`,
    `Conditions ${listSummary(data.essentials.status.conditions, counts.conditions)}`,
    `Implants and devices ${listSummary(data.essentials.status.devices, counts.devices)}`,
    `Pregnancy ${pregnancy ?? "not answered"}`,
  ].join(" · ");

  const sharingSummary = [
    data.cardPrinted ? `Card printed ${data.cardPrinted}` : "No card yet",
    shownCount > 0 ? `${shownCount} of 6 shown` : "Nothing ticked yet",
  ].join(" · ");

  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-4 sm:gap-5">
      {sample ? (
        <div className="rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}

      <header>
        <h1 className="text-[length:var(--t-title)] leading-[1.12]">Your record</h1>
        <p className="mt-2 text-[var(--muted-foreground)]">Everything you have saved. Edit any part.</p>
      </header>

      <SectionCard
        id="whoH"
        title="Who you are"
        summary={whoSummary}
        editHref="/app/record/edit/who"
      >
        <div className="flex flex-wrap items-start gap-4">
          <ProfilePhotoAvatar
            photoUrl={data.photoUrl}
            name={data.fullName}
            alt={data.photoUrl ? "Your photo" : ""}
            size="md"
          />
          <div className="min-w-0 flex-1 basis-[220px]">
            <DataRow label="Name">{name ?? <NotAnswered />}</DataRow>
            <DataRow label="Date of birth" mono={Boolean(dob)}>
              {dob ?? <NotAnswered />}
            </DataRow>
            <DataRow label="Sex at birth" className="border-b-0">
              {sex ?? <NotAnswered />}
            </DataRow>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="bodyH"
        title="Body"
        summary={bodySummary}
        editHref="/app/record/edit/body"
      >
        <div>
          <DataRow label="Height" mono={Boolean(height)}>
            {height ?? <NotAnswered />}
          </DataRow>
          <DataRow label="Weight" mono={Boolean(weight)}>
            {weight ?? <NotAnswered />}
          </DataRow>
          <DataRow label="Waist" mono={Boolean(waist)} className="border-b-0">
            {waist ?? <NotAnswered />}
          </DataRow>
        </div>
      </SectionCard>

      <SectionCard
        id="essH"
        title="Emergency essentials"
        summary={essentialsSummary}
        editHref="/app/record/edit/essentials"
      >
        <div>
          <DataRow label="Blood group">{blood ?? <NotAnswered />}</DataRow>
          <DataRow label="Allergies">
            {listDetail(
              data.essentials.status.allergies,
              data.essentials.items.allergies.map((item) => item.substance),
            )}
          </DataRow>
          <DataRow label="Medicines">
            {listDetail(
              data.essentials.status.medications,
              data.essentials.items.medications.map((item) => item.genericName),
            )}
          </DataRow>
          <DataRow label="Conditions">
            {listDetail(
              data.essentials.status.conditions,
              data.essentials.items.conditions.map((item) => item.name),
            )}
          </DataRow>
          <DataRow label="Implants and devices">
            {listDetail(
              data.essentials.status.devices,
              data.essentials.items.devices.map((item) => item.kind),
            )}
          </DataRow>
          <DataRow label="Pregnancy" className="border-b-0">
            {pregnancy ?? <NotAnswered />}
          </DataRow>
        </div>
        <ShowMeHow href="/app/guides/how-your-card-works" className="mt-3" />
      </SectionCard>

      <SectionCard
        id="sharingH"
        title="Sharing and card"
        summary={sharingSummary}
        editHref="/app/record/edit/sharing"
      >
        <div>
          {SHARE_KEYS.map((key, index) => (
            <DataRow
              key={key}
              label={SHARE_LABELS[key]}
              className={index === SHARE_KEYS.length - 1 ? "border-b-0" : undefined}
            >
              {data.sharing[key] ? (
                "Shown"
              ) : (
                <span className="font-semibold text-[var(--muted-foreground)] italic">Not shown</span>
              )}
            </DataRow>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/app/card" className={OUTLINE_LINK}>
            Open your card
          </Link>
          <Link href="/app/record/handover" className={OUTLINE_LINK}>
            Print or save handover
          </Link>
          <Link href="/app/record/mail" className={OUTLINE_LINK}>
            Send my record to my doctor
          </Link>
        </div>
      </SectionCard>

      <SectionCard
        id="historyH"
        title="Health history"
        summary={
          data.labCount > 0
            ? `Labs and biological age · ${data.labCount} result${data.labCount === 1 ? "" : "s"}`
            : "Labs and biological age · No results yet"
        }
        editHref="/app/record/labs"
        actionLabel="Open labs"
      >
        <DataRow label="Labs" className="border-b-0">
          {data.labCount > 0
            ? `${data.labCount} result${data.labCount === 1 ? "" : "s"} saved`
            : "None yet"}
        </DataRow>
      </SectionCard>

      <section aria-labelledby="laterH" className={CARD}>
        <h2 id="laterH" className="text-[length:var(--t-card)]">
          Coming later
        </h2>
        <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          These parts of your record are not built yet.
        </p>
        <ul className="mt-2">
          {COMING_LATER.map((item) => (
            <li
              key={item.title}
              className="border-b border-[var(--border)] py-3 last:border-b-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                  {item.title}
                </b>
                <Tag tone="plain" className="border border-[var(--border)]">
                  Coming later
                </Tag>
              </div>
              <p className="mt-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
                {item.note}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
