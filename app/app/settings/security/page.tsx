import { SecurityHome } from "@/components/settings/security-home";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyTwoStepStatus } from "@/lib/data/security";
import { getMySettings } from "@/lib/data/settings";

export default async function SecuritySettingsPage() {
  const [settings, twoStep, contacts] = await Promise.all([
    getMySettings(),
    getMyTwoStepStatus(),
    getMyEmergencyContacts(),
  ]);
  return (
    <SecurityHome
      twoStepEnabled={twoStep.enabled}
      idleLock={settings.idleLock}
      idleLockMinutes={settings.idleLockMinutes}
      showContactOnCard={settings.showContactOnCard && Boolean(settings.cardContactId)}
      hasContact={contacts.some((contact) => contact.kind === "contact")}
    />
  );
}
