import { TimelineScreen } from "@/components/app/timeline";
import { getMySharing } from "@/lib/data/card";
import { getEssentialCounts } from "@/lib/data/profile";
import { createClient } from "@/lib/supabase/server";
import { timelineItems, type TimelineRow } from "@/lib/timeline";

export default async function TimelinePage() {
  const supabase = await createClient();
  const [{ data }, counts, sharing] = await Promise.all([
    supabase
      .from("timeline_events")
      .select("id, at, kind, summary, detail, seen_at")
      .order("at", { ascending: false }),
    getEssentialCounts(),
    getMySharing(),
  ]);
  const rows = (data as TimelineRow[] | null) ?? [];
  const items = timelineItems(rows, { counts, sharing });

  return <TimelineScreen items={items} serverNow={new Date().toISOString()} />;
}
