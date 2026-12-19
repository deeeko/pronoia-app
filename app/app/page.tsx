import { HomeDashboard } from "@/components/home/dashboard";
import { JOINING_STEPS } from "@/components/ui/join-shell";
import { isCardOutOfDate, printedMonth } from "@/lib/card";
import { getMyActiveCard, getMyCardFreshness } from "@/lib/data/card";
import { getMyCustomFoods, getMyWeekSummary, getMyWeightKg } from "@/lib/data/daily";
import { getMyRecentAccess } from "@/lib/data/privacy";
import { getMySettings } from "@/lib/data/settings";
import { getMyUnreadCounts } from "@/lib/data/unread";
import {
  EMPTY_ESSENTIALS,
  firstName,
  getEssentialCounts,
  getMyIdentity,
  getMyProfile,
  getSevereAllergyCount,
} from "@/lib/data/profile";
import { REQUIRED_STEPS, resumePath, STEP_KEYS } from "@/lib/joining";
import { packByCode } from "@/lib/regions";

export default async function AppHomePage() {
  const [
    identity,
    profile,
    counts,
    severeAllergies,
    card,
    freshness,
    week,
    weightKg,
    customFoods,
    recentAccess,
    settings,
    unread,
  ] = await Promise.all([
    getMyIdentity(),
    getMyProfile(),
    getEssentialCounts(),
    getSevereAllergyCount(),
    getMyActiveCard(),
    getMyCardFreshness(),
    getMyWeekSummary(),
    getMyWeightKg(),
    getMyCustomFoods(),
    getMyRecentAccess(),
    getMySettings(),
    getMyUnreadCounts(),
  ]);

  const steps = profile?.profile_steps_completed ?? [];
  const resumeHref = resumePath(steps);
  const resumeStep = REQUIRED_STEPS.find((n) => !steps.includes(STEP_KEYS[n]));
  const resumeLabel = JOINING_STEPS.find((s) => s.n === resumeStep)?.label;
  const cardOutOfDate = card ? isCardOutOfDate(card.createdAt, freshness.lastUpdatedAt) : false;

  return (
    <HomeDashboard
      firstName={firstName(identity?.full_name)}
      photoUrl={identity?.photo_url ?? null}
      essentials={profile ?? EMPTY_ESSENTIALS}
      counts={counts}
      severeAllergies={severeAllergies}
      stepsCompleted={steps}
      resume={
        resumeHref && resumeStep
          ? { href: resumeHref, label: `Step ${resumeStep} of 8${resumeLabel ? `, ${resumeLabel}` : ""}` }
          : null
      }
      pack={packByCode(profile?.home_country ?? "")}
      cardPrinted={card ? printedMonth(card.createdAt) : null}
      cardLastUpdated={freshness.lastUpdatedAt ? printedMonth(freshness.lastUpdatedAt) : null}
      cardOutOfDate={cardOutOfDate}
      week={week}
      weightKg={weightKg}
      customFoods={customFoods}
      language={profile?.language}
      soundEnabled={settings.spokenReplies !== "off"}
      recentAccess={recentAccess}
      timelineUnread={unread.timeline}
    />
  );
}
