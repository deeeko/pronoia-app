-- 0009 Phase D: the detail line on timeline events, used by practice drills.
-- Additive only. Re-runnable. Needs 0001. Apply in Supabase -> SQL Editor
-- (see db/README.md).

alter table public.timeline_events
  add column if not exists detail text;

-- The table-level select and insert grants from 0001 cover the new column.
-- No policy change: timeline_events still accepts new own rows only.
