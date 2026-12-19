import type { Metadata } from "next";
import {
  completeStep,
  removeMyPhoto,
  saveDateOfBirth,
  saveFullName,
  saveMyPhoto,
  saveSex,
} from "@/app/join/actions";
import { IdentityForm } from "@/components/join/identity-form";
import { JoinFooter } from "@/components/join/join-footer";
import { JoinHeading, JoinShell } from "@/components/ui/join-shell";
import { getMyIdentity, getMyProfile, localNumberFor } from "@/lib/data/profile";
import { isSexValue } from "@/lib/identity";
import { completedSteps } from "@/lib/joining";

export const metadata: Metadata = {
  title: "Who you are · Pronoia",
};

export default async function JoinStepOne() {
  const [identity, profile] = await Promise.all([getMyIdentity(), getMyProfile()]);
  const [year = "", month = "", day = ""] = (identity?.date_of_birth ?? "").split("-");

  return (
    <JoinShell
      title="Who you are"
      lead="Saved as you go. Leave any time and pick up here."
      step={1}
      completed={completedSteps(profile?.profile_steps_completed)}
      localNumber={localNumberFor(profile?.home_country)}
      footer={<JoinFooter backHref="/consent" nextAction={completeStep.bind(null, 1)} />}
    >
      <JoinHeading title="Who you are" lead="So a responder knows who they are helping." />
      <IdentityForm
        initial={{
          fullName: identity?.full_name ?? "",
          photoUrl: identity?.photo_url ?? null,
          day,
          month,
          year,
          sex: isSexValue(profile?.sex) ? profile.sex : "not_answered",
        }}
        actions={{ saveFullName, saveDateOfBirth, saveSex, saveMyPhoto, removeMyPhoto }}
      />
    </JoinShell>
  );
}
