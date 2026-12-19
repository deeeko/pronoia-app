import { notFound } from "next/navigation";
import { FirstAidGuideView } from "@/components/guides/first-aid-guide";
import { recordWarnings, type EmergencyRecord } from "@/engine/emergency";
import { getFirstAidGuide } from "@/lib/guides";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile, localNumberFor } from "@/lib/data/profile";

export default async function FirstAidGuidePage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const guide = getFirstAidGuide(key);
  if (!guide) notFound();

  const [profile, essentials] = await Promise.all([getMyProfile(), getMyEssentials()]);
  const record: EmergencyRecord = {
    medications: essentials.items.medications.map((item) => item.genericName),
    allergies: essentials.items.allergies.map((item) => ({
      substance: item.substance,
      severity: item.severity,
    })),
    conditions: essentials.items.conditions.map((item) => item.name),
    pregnancy: essentials.pregnancy,
  };
  const warnings = recordWarnings(record, {
    who: "someone_else",
    tiles: guide.tile ? [guide.tile] : [],
    outcome: guide.outcome,
  });

  return (
    <FirstAidGuideView
      guide={guide}
      localNumber={localNumberFor(profile?.home_country)}
      warnings={warnings}
    />
  );
}
