import { IdleLockSettings } from "@/components/settings/idle-lock-settings";
import { getMySettings } from "@/lib/data/settings";

export default async function IdleLockSettingsPage() {
  const settings = await getMySettings();
  return (
    <IdleLockSettings
      initial={{ idleLock: settings.idleLock, idleLockMinutes: settings.idleLockMinutes }}
    />
  );
}
