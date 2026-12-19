import { redirect } from "next/navigation";
import { TwoStepChallenge } from "@/components/settings/two-step-challenge";
import { getMyTwoStepStatus } from "@/lib/data/security";

export default async function TwoStepChallengePage() {
  const status = await getMyTwoStepStatus();
  if (!status.enabled || !status.factor) redirect("/app");
  if (status.currentLevel === "aal2") redirect("/app");
  return (
    <TwoStepChallenge
      factorId={status.factor.id}
      friendlyName={status.factor.friendlyName}
    />
  );
}
