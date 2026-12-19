-- 0017 Phase C/D: complete the timeline writers. Additive and re-runnable.
-- Needs all migrations through 0016. Apply in Supabase -> SQL Editor (see
-- db/README.md).
--
-- Adds timeline events for card scans, response team openings, responder and
-- doctor record openings, consent withdrawal, clearer profile/card wording,
-- and a signed-in-only emergency check RPC. Security activity stays in
-- security_events and is not copied to the timeline.

-- ---------------------------------------------------------------------------
-- Keep the timeline trigger insert policy safe for the trigger owner role.
-- ---------------------------------------------------------------------------
drop policy if exists timeline_insert_trigger on public.timeline_events;
create policy timeline_insert_trigger on public.timeline_events
  for insert to public
  with check (
    owner_id = public.current_person_id()
    or current_user = 'postgres'
  );

-- ---------------------------------------------------------------------------
-- Card views: a public scan or a response team opening becomes a card scan.
-- ---------------------------------------------------------------------------
create or replace function public.log_card_view_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_summary text;
begin
  select c.owner_id into v_owner
  from public.emergency_cards c
  where c.id = new.card_id;

  if v_owner is null then
    return new;
  end if;

  if lower(btrim(coalesce(new.detail, ''))) = 'response team' then
    v_summary := 'A response team member opened your card.';
  else
    v_summary := 'Someone opened your emergency card.';
  end if;

  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (v_owner, 'card_scan', 'card_views', new.id, v_summary);

  return new;
end;
$$;

drop trigger if exists card_views_timeline on public.card_views;
create trigger card_views_timeline
  after insert on public.card_views
  for each row execute function public.log_card_view_event();

-- ---------------------------------------------------------------------------
-- Responder and doctor record openings both write to responder_access_log.
-- ---------------------------------------------------------------------------
create or replace function public.log_responder_access_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_summary text;
begin
  if lower(coalesce(new.detail, '')) like 'doctor link opened%' then
    v_summary := 'A doctor opened your record with a code.';
  else
    v_summary := 'A responder opened your record with a code.';
  end if;

  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'card_scan', 'responder_access_log', new.id, v_summary);

  return new;
end;
$$;

drop trigger if exists responder_access_log_timeline on public.responder_access_log;
create trigger responder_access_log_timeline
  after insert on public.responder_access_log
  for each row execute function public.log_responder_access_event();

-- ---------------------------------------------------------------------------
-- Consent: given on insert, withdrawn when withdrawn_at is first set.
-- ---------------------------------------------------------------------------
create or replace function public.log_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'consent', 'consents', new.id, 'Consent given');
  return new;
end;
$$;

drop trigger if exists consents_timeline on public.consents;
create trigger consents_timeline
  after insert on public.consents
  for each row execute function public.log_consent();

create or replace function public.log_consent_withdrawn()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.withdrawn_at is null and new.withdrawn_at is not null then
    insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
    values (new.owner_id, 'consent', 'consents', new.id, 'Consent withdrawn');
  end if;
  return new;
end;
$$;

drop trigger if exists consents_timeline_withdrawn on public.consents;
create trigger consents_timeline_withdrawn
  after update on public.consents
  for each row execute function public.log_consent_withdrawn();

-- ---------------------------------------------------------------------------
-- Profile steps: plain wording for each step, with body and essentials keeping
-- their own kinds.
-- ---------------------------------------------------------------------------
create or replace function public.log_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  step text;
begin
  if new.profile_steps_completed is distinct from old.profile_steps_completed then
    for step in
      select s from unnest(new.profile_steps_completed) as s
      where not (s = any (coalesce(old.profile_steps_completed, '{}')))
    loop
      insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
      values (
        new.person_id,
        case step when 'body' then 'body' when 'essentials' then 'essentials' else 'profile' end,
        case step when 'body' then 'body_metrics' else 'profiles' end,
        new.person_id,
        case step
          when 'identity' then 'Who you are saved'
          when 'body' then 'Body measures saved'
          when 'essentials' then 'Emergency essentials saved'
          when 'sharing' then 'Sharing choices saved'
          when 'history' then 'Health history saved'
          when 'lifestyle' then 'Lifestyle saved'
          when 'people' then 'Your people saved'
          when 'wishes' then 'Your wishes saved'
          else 'Profile step saved'
        end
      );
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_timeline on public.profiles;
create trigger profiles_timeline
  after update on public.profiles
  for each row execute function public.log_profile_change();

-- ---------------------------------------------------------------------------
-- Card made: a new card made right after revoking the old one is a replacement.
-- ---------------------------------------------------------------------------
create or replace function public.log_card_made()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_summary text := 'Emergency card made';
begin
  if exists (
    select 1
    from public.emergency_cards c
    where c.owner_id = new.owner_id
      and c.id <> new.id
      and c.revoked_at is not null
      and c.revoked_at > now() - interval '1 minute'
  ) then
    v_summary := 'Emergency card replaced';
  end if;

  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'card', 'emergency_cards', new.id, v_summary);
  return new;
end;
$$;

drop trigger if exists emergency_cards_timeline on public.emergency_cards;
create trigger emergency_cards_timeline
  after insert on public.emergency_cards
  for each row execute function public.log_card_made();

-- ---------------------------------------------------------------------------
-- Emergency check RPC: signed-in owner only. Practice drills keep using the
-- existing drill writer in app/app/emergency/actions.ts.
-- ---------------------------------------------------------------------------
create or replace function public.log_emergency_check(p_what text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_owner uuid;
  v_what text;
  v_id uuid;
begin
  v_owner := public.current_person_id();
  if v_owner is null then
    return jsonb_build_object('status', 'signed_out');
  end if;

  v_what := left(btrim(coalesce(p_what, '')), 160);
  if v_what = '' then
    v_what := 'Urgency reached';
  end if;

  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (v_owner, 'emergency', null, null, 'Emergency check: ' || v_what)
  returning id into v_id;

  return jsonb_build_object('status', 'ok', 'id', v_id);
end;
$$;

revoke all on function public.log_card_view_event() from public, anon;
grant execute on function public.log_card_view_event() to authenticated;
revoke all on function public.log_responder_access_event() from public, anon;
grant execute on function public.log_responder_access_event() to authenticated;
revoke all on function public.log_consent() from public, anon;
grant execute on function public.log_consent() to authenticated;
revoke all on function public.log_consent_withdrawn() from public, anon;
grant execute on function public.log_consent_withdrawn() to authenticated;
revoke all on function public.log_profile_change() from public, anon;
grant execute on function public.log_profile_change() to authenticated;
revoke all on function public.log_card_made() from public, anon;
grant execute on function public.log_card_made() to authenticated;
revoke all on function public.log_emergency_check(text) from public, anon;
grant execute on function public.log_emergency_check(text) to authenticated;
