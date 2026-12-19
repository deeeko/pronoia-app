import { EmergencyFlow } from "@/components/emergency/emergency-flow";
import { OfflineCacheSync } from "@/components/offline-cache-sync";
import { cardFront, cardUrl, printedMonth } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile } from "@/lib/data/profile";
import { getMySettings } from "@/lib/data/settings";
import { packByCode } from "@/lib/regions";
import { siteUrl } from "@/lib/site";
import type { EmergencyRecord } from "@/engine/emergency";

export default async function EmergencyPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const practiceParam = Array.isArray(params.practice) ? params.practice[0] : params.practice;
  const practice = practiceParam === "1" || practiceParam === "true" || practiceParam === "practice";

  const [profile, essentials, sharing, card, settings] = await Promise.all([
    getMyProfile(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
    getMySettings(),
  ]);
  const pack = packByCode(profile?.home_country ?? "");
  const front = cardFront(essentials, sharing);
  const cacheCard = card
    ? {
        front,
        qrText: cardUrl(siteUrl(), card.publicToken),
        printed: printedMonth(card.createdAt),
      }
    : null;
  const record: EmergencyRecord = {
    medications: essentials.items.medications.map((item) => item.genericName),
    allergies: essentials.items.allergies.map((item) => ({
      substance: item.substance,
      severity: item.severity,
    })),
    conditions: essentials.items.conditions.map((item) => item.name),
    pregnancy: essentials.pregnancy,
  };

  return (
    <>
      <OfflineCacheSync pack={pack} card={cacheCard} />
      <EmergencyFlow
        key={practice ? "practice" : "real"}
        pack={pack}
        record={record}
        practice={practice}
        cardToken={card?.publicToken ?? null}
        voiceSettings={{
          spokenReplies: settings.spokenReplies,
          voiceSpeed: settings.voiceSpeed,
        }}
      />
    </>
  );
}
