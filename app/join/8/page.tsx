import type { Metadata } from "next";
import { makeCard, saveSharing } from "@/app/join/actions";
import { ErrorText } from "@/components/join/save-status";
import { JoinFooter } from "@/components/join/join-footer";
import { SharingForm } from "@/components/join/sharing-form";
import { JoinHeading, JoinShell } from "@/components/ui/join-shell";
import { cardUrl } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile, localNumberFor } from "@/lib/data/profile";
import { completedSteps } from "@/lib/joining";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "What a stranger sees · Pronoia",
};

const FORM_ID = "make-card";

export default async function JoinStepEight({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ error }, profile, essentials, sharing, card] = await Promise.all([
    searchParams,
    getMyProfile(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
  ]);

  /* Before the card is made, the preview's code shows the site address; the real one is made with the card. */
  const qrText = card ? cardUrl(siteUrl(), card.publicToken) : siteUrl();

  return (
    <JoinShell
      title="What a stranger sees"
      lead="Saved as you go. Leave any time and pick up here."
      step={8}
      wide
      completed={completedSteps(profile?.profile_steps_completed)}
      localNumber={localNumberFor(profile?.home_country)}
      footer={
        <JoinFooter
          backHref="/join/3"
          nextAction={makeCard}
          nextLabel="Make my card"
          pendingLabel="Making your card…"
          formId={FORM_ID}
        />
      }
    >
      <div className="max-w-[460px]">
        <JoinHeading
          title="What a stranger sees"
          lead="Someone who scans your card or lock screen sees only what you tick. Nothing is ticked for you."
        />
      </div>
      {error === "card" ? (
        <p className="mt-4 text-[length:var(--t-small)]" role="alert">
          <ErrorText>Your card wasn&apos;t made. Check your connection and try again.</ErrorText>
        </p>
      ) : null}
      <SharingForm
        essentials={essentials}
        initial={sharing}
        qrText={qrText}
        formId={FORM_ID}
        saveSharing={saveSharing}
      />
    </JoinShell>
  );
}
