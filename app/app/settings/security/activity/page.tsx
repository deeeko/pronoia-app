import { headers } from "next/headers";
import { SecurityActivity } from "@/components/settings/security-activity";
import { getMySecurityEvents } from "@/lib/data/security";
import { deviceNameFromUserAgent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

export default async function SecurityActivityPage() {
  const [supabase, headerList, events] = await Promise.all([
    createClient(),
    headers(),
    getMySecurityEvents(),
  ]);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const userAgent = headerList.get("user-agent") ?? "";

  return (
    <SecurityActivity
      deviceName={deviceNameFromUserAgent(userAgent)}
      userAgent={userAgent}
      lastSignInAt={user?.last_sign_in_at ?? null}
      events={events}
    />
  );
}
