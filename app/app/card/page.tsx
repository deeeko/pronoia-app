import type { Metadata } from "next";
import { CardManager } from "@/components/card/card-manager";
import { HomeScreenHelp } from "@/components/card/home-screen-help";
import { OfflineCacheSync } from "@/components/offline-cache-sync";
import { makeMyCard, makeNewCode } from "./actions";
import { cardFront, cardUrl, isCardOutOfDate, printedMonth } from "@/lib/card";
import { getMyActiveCard, getMyCardFreshness, getMySharing } from "@/lib/data/card";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile } from "@/lib/data/profile";
import { getMyTwoStepStatus } from "@/lib/data/security";
import { getMySettings } from "@/lib/data/settings";
import { packByCode } from "@/lib/regions";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Your emergency card · Pronoia",
};

export default async function AppCardPage() {
  const [profile, essentials, sharing, card, freshness, settings, contacts, twoStep] = await Promise.all([
    getMyProfile(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
    getMyCardFreshness(),
    getMySettings(),
    getMyEmergencyContacts(),
    getMyTwoStepStatus(),
  ]);
  const pack = packByCode(profile?.home_country ?? "");
  const front = cardFront(essentials, sharing);
  const initialCard = card
    ? {
        publicToken: card.publicToken,
        createdAt: card.createdAt,
        printed: printedMonth(card.createdAt),
        qrText: cardUrl(siteUrl(), card.publicToken),
      }
    : null;
  const cardOutOfDate = card ? isCardOutOfDate(card.createdAt, freshness.lastUpdatedAt) : false;

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <OfflineCacheSync
        pack={pack}
        card={initialCard ? { front, qrText: initialCard.qrText, printed: initialCard.printed } : null}
      />
      <CardManager
        initialCard={initialCard}
        front={front}
        pack={pack}
        makeMyCard={makeMyCard}
        makeNewCode={makeNewCode}
        essentials={essentials}
        initialSharing={sharing}
        cardVisibility={settings.cardVisibility}
        lastUpdated={freshness.lastUpdatedAt ? printedMonth(freshness.lastUpdatedAt) : null}
        outOfDate={cardOutOfDate}
        showContactOnCard={settings.showContactOnCard}
        cardContactId={settings.cardContactId}
        contacts={contacts}
        twoStepEnabled={twoStep.enabled}
      />
      <div className="mt-4">
        <HomeScreenHelp />
      </div>
    </div>
  );
}
