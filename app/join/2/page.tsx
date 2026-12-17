import type { Metadata } from "next";
import { completeStep, saveBody } from "@/app/join/actions";
import { BodyForm } from "@/components/join/body-form";
import { JoinFooter } from "@/components/join/join-footer";
import { JoinHeading, JoinShell } from "@/components/ui/join-shell";
import { initialBody } from "@/lib/body";
import { getMyBody, getMyProfile, localNumberFor } from "@/lib/data/profile";
import { completedSteps } from "@/lib/joining";
import { packByCode } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Your body · Pronoia",
};

export default async function JoinStepTwo() {
  const [profile, body] = await Promise.all([getMyProfile(), getMyBody()]);
  const countryUnits = packByCode(profile?.home_country ?? "").units;

  return (
    <JoinShell
      title="Your body"
      lead="Saved as you go. Leave any time and pick up here."
      step={2}
      completed={completedSteps(profile?.profile_steps_completed)}
      localNumber={localNumberFor(profile?.home_country)}
      footer={<JoinFooter backHref="/join/1" nextAction={completeStep.bind(null, 2)} />}
    >
      <JoinHeading title="Your body" lead="Three measures. Pronoia works out what they mean." />
      <BodyForm initial={initialBody(body, countryUnits)} actions={{ saveBody }} />
    </JoinShell>
  );
}
