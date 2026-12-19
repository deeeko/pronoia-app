import { TwoStepSettings } from "@/components/settings/two-step-settings";
import { getMyRecoveryCodeSummary, getMyTwoStepStatus } from "@/lib/data/security";

export default async function TwoStepSettingsPage() {
  const [status, recovery] = await Promise.all([
    getMyTwoStepStatus(),
    getMyRecoveryCodeSummary(),
  ]);
  return (
    <TwoStepSettings
      initial={{
        enabled: status.enabled,
        factor: status.factor
          ? { friendlyName: status.factor.friendlyName, createdAt: status.factor.createdAt }
          : null,
        recoveryTotal: recovery.total,
        recoveryRemaining: recovery.remaining,
      }}
    />
  );
}
