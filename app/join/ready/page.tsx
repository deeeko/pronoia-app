import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CardReady } from "@/components/join/card-ready";
import { JoinHeading, JoinShell } from "@/components/ui/join-shell";
import { cardFront, cardUrl, printedMonth } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile, localNumberFor } from "@/lib/data/profile";
import { completedSteps } from "@/lib/joining";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Your card is ready · Pronoia",
};

/* After step 8. Without an active card there is nothing to show: back to step 8. */
export default async function CardReadyPage() {
  const [profile, essentials, sharing, card] = await Promise.all([
    getMyProfile(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
  ]);
  if (!card) redirect("/join/8");

  return (
    <JoinShell
      title="Your card is ready"
      lead="You are ready. Everything else can wait."
      completed={completedSteps(profile?.profile_steps_completed)}
      localNumber={localNumberFor(profile?.home_country)}
    >
      <div className="max-w-[520px]">
        <div className="max-w-[460px]">
          <JoinHeading
            title="Your card is ready"
            lead="It works when your phone is locked, broken or lost. Tap it to see the paramedic side."
          />
        </div>
        <CardReady
          front={cardFront(essentials, sharing)}
          qrText={cardUrl(siteUrl(), card.publicToken)}
          printed={printedMonth(card.createdAt)}
        />
      </div>
    </JoinShell>
  );
}
