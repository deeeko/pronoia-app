import { PrivacySettings } from "@/components/settings/privacy-settings";
import { cardUrl, printedMonth } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyDoctorLinks, getMyDoctorRequests } from "@/lib/data/doctor";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyCardViews, getMyConsents, getMyResponderAccess } from "@/lib/data/privacy";
import { getMyProfile } from "@/lib/data/profile";
import { getMyTwoStepStatus } from "@/lib/data/security";
import { getMySettings } from "@/lib/data/settings";
import { getMyTeamInvites } from "@/lib/data/team";
import { packByCode } from "@/lib/regions";
import { siteUrl } from "@/lib/site";

export default async function PrivacySettingsPage() {
  const [
    settings,
    essentials,
    sharing,
    card,
    contacts,
    views,
    responderAccess,
    consents,
    twoStep,
    profile,
    teamInvites,
    doctorLinks,
    doctorRequests,
  ] = await Promise.all([
    getMySettings(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
    getMyEmergencyContacts(),
    getMyCardViews(),
    getMyResponderAccess(),
    getMyConsents(),
    getMyTwoStepStatus(),
    getMyProfile(),
    getMyTeamInvites(),
    getMyDoctorLinks(),
    getMyDoctorRequests(),
  ]);
  const baseUrl = siteUrl();
  const link = card ? cardUrl(baseUrl, card.publicToken) : null;
  const offlinePack = packByCode(profile?.home_country ?? "");

  return (
    <PrivacySettings
      settings={settings}
      essentials={essentials}
      sharing={sharing}
      qrText={link ?? baseUrl}
      liveLink={link}
      cardPrinted={card ? printedMonth(card.createdAt) : null}
      contacts={contacts}
      views={views}
      responderAccess={responderAccess}
      consents={consents}
      offlinePack={offlinePack}
      teamInvites={teamInvites}
      doctorLinks={doctorLinks}
      doctorRequests={doctorRequests}
      ownerToken={profile?.person_id ?? null}
      siteUrl={baseUrl}
      twoStepEnabled={twoStep.enabled}
    />
  );
}
