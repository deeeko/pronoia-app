import { HomeDashboard } from "@/components/home/dashboard";
import { JOINING_STEPS } from "@/components/ui/join-shell";
import { printedMonth } from "@/lib/card";
import { getMyActiveCard } from "@/lib/data/card";
import {
  EMPTY_ESSENTIALS,
  firstName,
  getEssentialCounts,
  getMyIdentity,
  getMyProfile,
  getSevereAllergyCount,
} from "@/lib/data/profile";
import { EMPTY_WEEK } from "@/lib/home";
import { REQUIRED_STEPS, resumePath, STEP_KEYS } from "@/lib/joining";
import { packByCode } from "@/lib/regions";

export default async function AppHomePage() {
  const [identity, profile, counts, severeAllergies, card] = await Promise.all([
    getMyIdentity(),
    getMyProfile(),
    getEssentialCounts(),
    getSevereAllergyCount(),
    getMyActiveCard(),
  ]);

  const steps = profile?.profile_steps_completed ?? [];
  const resumeHref = resumePath(steps);
  const resumeStep = REQUIRED_STEPS.find((n) => !steps.includes(STEP_KEYS[n]));
  const resumeLabel = JOINING_STEPS.find((s) => s.n === resumeStep)?.label;

  return (
    <HomeDashboard
      firstName={firstName(identity?.full_name)}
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
      week={EMPTY_WEEK}
    />
  );
}
