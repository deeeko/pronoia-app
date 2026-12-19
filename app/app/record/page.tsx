import { RecordView } from "@/components/app/record-view";
import { initialBody } from "@/lib/body";
import { printedMonth } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyLabResults } from "@/lib/data/labs";
import { getMyBody, getMyIdentity, getMyProfile } from "@/lib/data/profile";
import { packByCode } from "@/lib/regions";

export default async function RecordPage() {
  const [identity, profile, body, essentials, sharing, card, labs] = await Promise.all([
    getMyIdentity(),
    getMyProfile(),
    getMyBody(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
    getMyLabResults(),
  ]);

  const countryUnits = packByCode(profile?.home_country ?? "").units;

  return (
    <RecordView
      data={{
        fullName: identity?.full_name ?? null,
        dateOfBirth: identity?.date_of_birth ?? null,
        photoUrl: identity?.photo_url ?? null,
        sex: profile?.sex ?? null,
        body: initialBody(body, countryUnits),
        essentials,
        sharing,
        cardPrinted: card ? printedMonth(card.createdAt) : null,
        labCount: labs.length,
      }}
    />
  );
}
