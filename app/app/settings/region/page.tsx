import { RegionSettings } from "@/components/settings/region-settings";
import { getMyProfile } from "@/lib/data/profile";
import { getMySettings } from "@/lib/data/settings";

export default async function RegionSettingsPage() {
  const [profile, settings] = await Promise.all([getMyProfile(), getMySettings()]);
  return (
    <RegionSettings
      initial={settings}
      homeCountry={profile?.home_country ?? "NG"}
    />
  );
}
