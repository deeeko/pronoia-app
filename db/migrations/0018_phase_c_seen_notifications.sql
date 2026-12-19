-- 0018 Phase C/D: seen timestamps and owner-only seen RPCs.
-- Additive and re-runnable. Needs all migrations through 0017. RLS is
-- unchanged: the RPCs are security definer and owner-scoped.
-- Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Seen timestamps. Existing rows are backfilled once when each column is first
-- added, so re-running this migration never marks new unread rows as seen.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'card_views' and column_name = 'seen_at'
  ) then
    alter table public.card_views add column seen_at timestamptz;
    update public.card_views set seen_at = viewed_at;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'responder_access_log' and column_name = 'seen_at'
  ) then
    alter table public.responder_access_log add column seen_at timestamptz;
    update public.responder_access_log set seen_at = opened_at;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'timeline_events' and column_name = 'seen_at'
  ) then
    alter table public.timeline_events add column seen_at timestamptz;
    update public.timeline_events set seen_at = at;
  end if;
end;
$$;

-- Own actions are seen immediately. Card scans, responder/doctor opens and
-- emergency checks start unseen (seen_at null).
create or replace function public.set_timeline_seen_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind in ('card_scan', 'emergency') then
    new.seen_at := null;
  else
    new.seen_at := coalesce(new.seen_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists timeline_events_seen_at on public.timeline_events;
create trigger timeline_events_seen_at
  before insert on public.timeline_events
  for each row execute function public.set_timeline_seen_at();

-- ---------------------------------------------------------------------------
-- Mark all unseen card openings (card views and responder/doctor opens) seen
-- for the signed-in owner.
-- ---------------------------------------------------------------------------
create or replace function public.mark_card_opens_seen()
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_owner uuid;
  v_cards integer := 0;
  v_responder integer := 0;
begin
  v_owner := public.current_person_id();
  if v_owner is null then
    return jsonb_build_object('status', 'signed_out');
  end if;

  update public.card_views cv
  set seen_at = now()
  where cv.seen_at is null
    and exists (
      select 1 from public.emergency_cards c
      where c.id = cv.card_id and c.owner_id = v_owner
    );
  get diagnostics v_cards = row_count;

  update public.responder_access_log ral
  set seen_at = now()
  where ral.owner_id = v_owner and ral.seen_at is null;
  get diagnostics v_responder = row_count;

  return jsonb_build_object(
    'status', 'ok',
    'card_views', v_cards,
    'responder_access', v_responder
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Mark timeline events seen for the signed-in owner. With no timestamp, all
-- unseen events are marked; with p_up_to, only events at or before it.
-- ---------------------------------------------------------------------------
create or replace function public.mark_timeline_seen(p_up_to timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_owner uuid;
  v_marked integer := 0;
begin
  v_owner := public.current_person_id();
  if v_owner is null then
    return jsonb_build_object('status', 'signed_out');
  end if;

  update public.timeline_events te
  set seen_at = now()
  where te.owner_id = v_owner
    and te.seen_at is null
    and (p_up_to is null or te.at <= p_up_to);
  get diagnostics v_marked = row_count;

  return jsonb_build_object('status', 'ok', 'marked', v_marked);
end;
$$;

revoke all on function public.set_timeline_seen_at() from public, anon;
grant execute on function public.set_timeline_seen_at() to authenticated;
revoke all on function public.mark_card_opens_seen() from public, anon;
grant execute on function public.mark_card_opens_seen() to authenticated;
revoke all on function public.mark_timeline_seen(timestamptz) from public, anon;
grant execute on function public.mark_timeline_seen(timestamptz) to authenticated;
