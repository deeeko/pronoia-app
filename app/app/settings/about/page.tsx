import packageJson from "../../../../package.json";
import { AboutScreen } from "@/components/settings/about-screen";
import { getMyProfile } from "@/lib/data/profile";
import { getMySettings } from "@/lib/data/settings";
import { packByCode } from "@/lib/regions";

export default async function AboutPage() {
  const [profile, settings] = await Promise.all([getMyProfile(), getMySettings()]);
  const pack = packByCode(settings.currentCountry ?? profile?.home_country ?? "NG");
  return <AboutScreen appVersion={packageJson.version} pack={pack} />;
}
