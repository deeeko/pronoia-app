-- 0012 Phase D: daily logs appear on the timeline.
-- Additive only. Row-level security is unchanged: timeline_events stays
-- append-only, so deleting a log row does not delete its timeline row.
-- Needs 0001 and 0005. Re-runnable. Apply in Supabase -> SQL Editor
-- (see db/README.md).

-- ---------------------------------------------------------------------------
-- Activity log: one timeline row after insert, with a plain summary such as
-- "Run, 5.0 km · 28:00". Missing distance or duration is simply left out.
-- ---------------------------------------------------------------------------
create or replace function public.log_activity_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_label text;
  v_parts text[] := array[]::text[];
  v_summary text;
begin
  v_label := case lower(new.activity)
    when 'run' then 'Run'
    when 'walk' then 'Walk'
    when 'cycle' then 'Cycle'
    when 'swim' then 'Swim'
    when 'yoga' then 'Yoga'
    when 'gym' then 'Gym'
    when 'hike' then 'Hike'
    when 'dance' then 'Dance'
    when 'other' then 'Other'
    else coalesce(nullif(initcap(new.activity), ''), 'Activity')
  end;

  if new.distance_km is not null then
    v_parts := array_append(v_parts, to_char(new.distance_km, 'FM999999990.0') || ' km');
  end if;

  if new.duration_s is not null then
    if new.duration_s >= 3600 then
      v_parts := array_append(
        v_parts,
        (new.duration_s / 3600)::text || ':'
          || lpad(((new.duration_s % 3600) / 60)::text, 2, '0') || ':'
          || lpad((new.duration_s % 60)::text, 2, '0')
      );
    else
      v_parts := array_append(
        v_parts,
        (new.duration_s / 60)::text || ':'
          || lpad((new.duration_s % 60)::text, 2, '0')
      );
    end if;
  end if;

  v_summary := v_label || case
    when cardinality(v_parts) > 0
      then ', ' || array_to_string(v_parts, ' ' || chr(183) || ' ')
    else ''
  end;

  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'activity', 'activity_log', new.id, v_summary);
  return new;
end;
$$;

drop trigger if exists activity_log_timeline on public.activity_log;
create trigger activity_log_timeline
  after insert on public.activity_log
  for each row execute function public.log_activity_event();

-- ---------------------------------------------------------------------------
-- Meal log: one timeline row after insert, with the meal description as the
-- summary (for example "2 eggs" or "1 bowl of rice").
-- ---------------------------------------------------------------------------
create or replace function public.log_meal_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'meal', 'meal_log', new.id, new.description);
  return new;
end;
$$;

drop trigger if exists meal_log_timeline on public.meal_log;
create trigger meal_log_timeline
  after insert on public.meal_log
  for each row execute function public.log_meal_event();
