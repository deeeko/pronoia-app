import test from "node:test";
import assert from "node:assert/strict";
import {
  countUnreadTimelineEvents,
  isUnreadTimelineEvent,
  isUnreadTimelineKind,
  unreadBadgeLabel,
} from "./unread";

test("unread timeline counts only unseen card scans and emergency checks", () => {
  const rows = [
    { kind: "card_scan", seen_at: null },
    { kind: "emergency", seen_at: null },
    { kind: "card_scan", seen_at: "2026-12-18T10:00:00.000Z" },
    { kind: "activity", seen_at: null },
    { kind: "card", seen_at: "2026-12-18T10:00:00.000Z" },
    { kind: "profile", seen_at: null },
  ];
  assert.equal(countUnreadTimelineEvents(rows), 2);
  assert.equal(isUnreadTimelineEvent({ kind: "card_scan", seen_at: null }), true);
  assert.equal(isUnreadTimelineEvent({ kind: "emergency", seen_at: null }), true);
  assert.equal(isUnreadTimelineEvent({ kind: "activity", seen_at: null }), false);
  assert.equal(isUnreadTimelineEvent({ kind: "card_scan", seen_at: "2026-12-18T10:00:00.000Z" }), false);
  assert.equal(isUnreadTimelineKind("card_scan"), true);
  assert.equal(isUnreadTimelineKind("emergency"), true);
  assert.equal(isUnreadTimelineKind("meal"), false);
});

test("unread badge wording is plain and counts events", () => {
  assert.equal(unreadBadgeLabel(1), "1 new event");
  assert.equal(unreadBadgeLabel(3), "3 new events");
  assert.equal(unreadBadgeLabel(0), "0 new events");
  assert.equal(unreadBadgeLabel(-2), "0 new events");
});
