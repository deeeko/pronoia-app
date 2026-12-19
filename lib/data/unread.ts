import { createClient } from "@/lib/supabase/server";
import { countUnreadTimelineEvents } from "@/lib/unread";

export type UnreadCounts = {
  timeline: number;
  cardOpens: number;
};

export async function getMyUnreadCounts(): Promise<UnreadCounts> {
  const supabase = await createClient();
  const [timelineResult, cardResult, responderResult] = await Promise.all([
    supabase
      .from("timeline_events")
      .select("kind, seen_at")
      .is("seen_at", null)
      .in("kind", ["card_scan", "emergency"]),
    supabase
      .from("card_views")
      .select("id", { count: "exact", head: true })
      .is("seen_at", null),
    supabase
      .from("responder_access_log")
      .select("id", { count: "exact", head: true })
      .is("seen_at", null),
  ]);

  const timelineRows =
    (timelineResult.data as { kind: string; seen_at: string | null }[] | null) ?? [];
  const timeline = countUnreadTimelineEvents(timelineRows);
  const cardOpens = (cardResult.count ?? 0) + (responderResult.count ?? 0);
  return { timeline, cardOpens };
}
