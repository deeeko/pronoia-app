/*
 * Unread timeline helpers. Only events about someone else opening the card or
 * record, and real emergency checks, count as unread.
 */
export const UNREAD_TIMELINE_KINDS = ["card_scan", "emergency"] as const;

export type UnreadTimelineRow = {
  kind: string;
  seen_at?: string | null;
};

export function isUnreadTimelineKind(kind: string): boolean {
  return (UNREAD_TIMELINE_KINDS as readonly string[]).includes(kind);
}

export function isUnreadTimelineEvent(row: UnreadTimelineRow): boolean {
  return row.seen_at === null && isUnreadTimelineKind(row.kind);
}

export function countUnreadTimelineEvents(rows: readonly UnreadTimelineRow[]): number {
  return rows.filter(isUnreadTimelineEvent).length;
}

export function unreadBadgeLabel(count: number): string {
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return `${n} new event${n === 1 ? "" : "s"}`;
}
