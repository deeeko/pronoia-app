import { VoiceSettings } from "@/components/settings/voice-settings";
import { getMySettings } from "@/lib/data/settings";

export default async function VoiceSettingsPage() {
  const settings = await getMySettings();
  return <VoiceSettings initial={settings} />;
}
