import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  removeEssentialItem,
  removeMyPhoto,
  saveBloodGroup,
  saveBody,
  saveDateOfBirth,
  saveEssentialItem,
  saveEssentialStatus,
  saveFullName,
  saveMyPhoto,
  savePregnancy,
  saveSex,
  saveSharing,
} from "@/app/join/actions";
import { BodyForm } from "@/components/join/body-form";
import { EssentialsForm } from "@/components/join/essentials-form";
import { IdentityForm } from "@/components/join/identity-form";
import { SharingForm } from "@/components/join/sharing-form";
import { initialBody } from "@/lib/body";
import { cardUrl } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyBody, getMyIdentity, getMyProfile } from "@/lib/data/profile";
import { isSexValue } from "@/lib/identity";
import { packByCode } from "@/lib/regions";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Edit your record · Pronoia",
};

const SECTIONS = {
  who: {
    title: "Who you are",
    lead: "Change your name, date of birth, sex at birth or photo.",
  },
  body: {
    title: "Body",
    lead: "Change your height, weight or waist.",
  },
  essentials: {
    title: "Emergency essentials",
    lead: "Change what a responder needs first.",
  },
  sharing: {
    title: "Sharing and card",
    lead: "Choose what a stranger sees when they scan your card.",
  },
} as const;

type Section = keyof typeof SECTIONS;

function isSection(value: string): value is Section {
  return value === "who" || value === "body" || value === "essentials" || value === "sharing";
}

const BACK_LINK =
  "inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const CARD =
  "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const OUTLINE_LINK =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--primary)] bg-transparent px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--sea-tint)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

export default async function RecordEditPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  const meta = SECTIONS[section];

  return (
    <div
      className={cn(
        "mx-auto grid w-full gap-4",
        section === "sharing" ? "max-w-[960px]" : "max-w-[640px]",
      )}
    >
      <Link href="/app/record" className={BACK_LINK}>
        Back to your record
      </Link>

      <header>
        <h1 className="text-[length:var(--t-title)] leading-[1.12] [overflow-wrap:anywhere]">
          {meta.title}
        </h1>
        <p className="mt-2 text-[var(--muted-foreground)]">{meta.lead}</p>
      </header>

      <section className={CARD}>
        {section === "who" ? <WhoEdit /> : null}
        {section === "body" ? <BodyEdit /> : null}
        {section === "essentials" ? <EssentialsEdit /> : null}
        {section === "sharing" ? <SharingEdit /> : null}
      </section>
    </div>
  );
}

async function WhoEdit() {
  const [identity, profile] = await Promise.all([getMyIdentity(), getMyProfile()]);
  const [year = "", month = "", day = ""] = (identity?.date_of_birth ?? "").split("-");
  return (
    <IdentityForm
      initial={{
        fullName: identity?.full_name ?? "",
        photoUrl: identity?.photo_url ?? null,
        day,
        month,
        year,
        sex: isSexValue(profile?.sex) ? profile.sex : "not_answered",
      }}
      actions={{ saveFullName, saveDateOfBirth, saveSex, saveMyPhoto, removeMyPhoto }}
    />
  );
}

async function BodyEdit() {
  const [profile, body] = await Promise.all([getMyProfile(), getMyBody()]);
  const countryUnits = packByCode(profile?.home_country ?? "").units;
  return <BodyForm initial={initialBody(body, countryUnits)} actions={{ saveBody }} />;
}

async function EssentialsEdit() {
  const essentials = await getMyEssentials();
  return (
    <EssentialsForm
      initial={essentials}
      actions={{
        saveBloodGroup,
        savePregnancy,
        saveEssentialStatus,
        saveEssentialItem,
        removeEssentialItem,
      }}
    />
  );
}

async function SharingEdit() {
  const [essentials, sharing, card] = await Promise.all([
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
  ]);
  const qrText = card ? cardUrl(siteUrl(), card.publicToken) : siteUrl();
  return (
    <>
      <SharingForm
        essentials={essentials}
        initial={sharing}
        qrText={qrText}
        formId="edit-sharing"
        saveSharing={saveSharing}
      />
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/app/card" className={OUTLINE_LINK}>
          Open your card
        </Link>
      </div>
    </>
  );
}
