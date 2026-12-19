import { DailySettings } from "@/components/settings/daily-settings";
import { getMySettings } from "@/lib/data/settings";

export default async function DailySettingsPage() {
  const settings = await getMySettings();
  return <DailySettings initial={settings} />;
}
