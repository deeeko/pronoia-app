-- 0016 Phase D: repair the Daily activity and meal logging path.
-- Additive and re-runnable. Needs all migrations through 0015. Apply in
-- Supabase -> SQL Editor (see db/README.md).
--
-- The timeline trigger functions are security definer and insert into
-- timeline_events. With forced RLS, a trigger owner role that is subject to
-- RLS also needs an insert policy for timeline_events. This policy allows the
-- same owner-only rule as timeline_insert_own, so the trigger cannot reject a
-- valid activity or meal insert. The trigger functions also handle odd or
-- empty values without aborting the insert.

drop policy if exists timeline_insert_trigger on public.timeline_events;
create policy timeline_insert_trigger on public.timeline_events
  for insert to public
  with check (owner_id = public.current_person_id());

grant select, insert on public.timeline_events to authenticated;
grant select, insert, update, delete on public.activity_log, public.meal_log to authenticated;

create or replace function public.log_activity_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_activity text := lower(btrim(coalesce(new.activity, '')));
  v_label text;
  v_parts text[] := array[]::text[];
  v_summary text;
begin
  v_label := case v_activity
    when 'run' then 'Run'
    when 'walk' then 'Walk'
    when 'cycle' then 'Cycle'
    when 'swim' then 'Swim'
    when 'yoga' then 'Yoga'
    when 'gym' then 'Gym'
    when 'hike' then 'Hike'
    when 'dance' then 'Dance'
    when 'other' then 'Other'
    else coalesce(nullif(initcap(v_activity), ''), 'Activity')
  end;

  if new.distance_km is not null and new.distance_km >= 0 then
    v_parts := array_append(v_parts, to_char(new.distance_km, 'FM999999990.0') || ' km');
  end if;

  if new.duration_s is not null and new.duration_s >= 0 then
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

create or replace function public.log_meal_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (
    new.owner_id,
    'meal',
    'meal_log',
    new.id,
    coalesce(nullif(btrim(new.description), ''), 'Meal')
  );
  return new;
end;
$$;

revoke all on function public.log_activity_event() from public, anon;
grant execute on function public.log_activity_event() to authenticated;
revoke all on function public.log_meal_event() from public, anon;
grant execute on function public.log_meal_event() to authenticated;
