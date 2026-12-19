import { EmergencySettings } from "@/components/settings/emergency-settings";
import { printedMonth } from "@/lib/card";
import { getMyActiveCard } from "@/lib/data/card";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyProfile } from "@/lib/data/profile";
import { getMySettings } from "@/lib/data/settings";

export default async function EmergencySettingsPage() {
  const [settings, card, contacts, profile] = await Promise.all([
    getMySettings(),
    getMyActiveCard(),
    getMyEmergencyContacts(),
    getMyProfile(),
  ]);

  return (
    <EmergencySettings
      settings={settings}
      card={card ? { printed: printedMonth(card.createdAt), createdAt: card.createdAt } : null}
      initialContacts={contacts}
      homeCountry={profile?.home_country ?? "NG"}
    />
  );
}
