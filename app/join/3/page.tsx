import type { Metadata } from "next";
import {
  completeStep,
  removeEssentialItem,
  saveBloodGroup,
  saveEssentialItem,
  saveEssentialStatus,
  savePregnancy,
} from "@/app/join/actions";
import { EssentialsForm } from "@/components/join/essentials-form";
import { JoinFooter } from "@/components/join/join-footer";
import { JoinHeading, JoinShell } from "@/components/ui/join-shell";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile, localNumberFor } from "@/lib/data/profile";
import { completedSteps } from "@/lib/joining";

export const metadata: Metadata = {
  title: "Emergency essentials · Pronoia",
};

export default async function JoinStepThree() {
  const [profile, essentials] = await Promise.all([getMyProfile(), getMyEssentials()]);

  return (
    <JoinShell
      title="Emergency essentials"
      lead="Saved as you go. Leave any time and pick up here."
      step={3}
      completed={completedSteps(profile?.profile_steps_completed)}
      localNumber={localNumberFor(profile?.home_country)}
      footer={<JoinFooter backHref="/join/2" nextAction={completeStep.bind(null, 3)} />}
    >
      <JoinHeading
        title="Emergency essentials"
        lead={'The six things a paramedic asks first. Nothing is filled in for you: each one starts as "Not answered".'}
      />
      <EssentialsForm
        initial={essentials}
        actions={{
          saveBloodGroup,
          savePregnancy,
          saveEssentialStatus,
          saveEssentialItem,
          removeEssentialItem,
        }}
      />
    </JoinShell>
  );
}
