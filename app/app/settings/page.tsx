import { SettingsHome } from "@/components/settings/settings-home";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyIdentity, getMyProfile } from "@/lib/data/profile";
import { getMyTwoStepStatus } from "@/lib/data/security";
import { getMySettings } from "@/lib/data/settings";
import { SHARE_KEYS } from "@/lib/card";

export default async function SettingsPage() {
  const [identity, profile, settings, card, contacts, sharing, twoStep] = await Promise.all([
    getMyIdentity(),
    getMyProfile(),
    getMySettings(),
    getMyActiveCard(),
    getMyEmergencyContacts(),
    getMySharing(),
    getMyTwoStepStatus(),
  ]);

  return (
    <SettingsHome
      fullName={identity?.full_name ?? null}
      email={identity?.email ?? null}
      photoUrl={identity?.photo_url ?? null}
      homeCountry={profile?.home_country ?? "NG"}
      settings={settings}
      hasCard={Boolean(card)}
      contactCount={contacts.filter((contact) => contact.kind === "contact").length}
      sharingCount={SHARE_KEYS.filter((key) => sharing[key]).length}
      twoStepEnabled={twoStep.enabled}
    />
  );
}
