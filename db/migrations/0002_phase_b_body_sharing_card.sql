-- 0002 Phase B2: body measurements, sharing ticks and the emergency card, plus
-- timeline events for the body step, the essentials step and a card made.
-- Row-level security: a person can only read and write their own rows.
-- Needs 0001. Re-runnable. Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Body: one row per person. Always stored in metric (cm, kg); the unit the
-- owner chose is kept only for showing the numbers back. Waist is optional and
-- follows height_unit (cm, or inches when ft_in is chosen).
-- Weight units are kg and lb only (PHASE-B-DECISIONS 3).
-- ---------------------------------------------------------------------------
create table if not exists public.body_metrics (
  person_id uuid primary key references public.profiles (person_id) on delete cascade,
  height_cm numeric(5, 1) check (height_cm between 50 and 280),
  weight_kg numeric(5, 1) check (weight_kg between 10 and 500),
  waist_cm numeric(5, 1) check (waist_cm between 30 and 300),
  height_unit text not null default 'cm' check (height_unit in ('cm', 'ft_in')),
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Sharing: one tick per essential, saying whether it shows on the emergency
-- card. Every tick starts false: nothing is shared until the owner says so.
-- ---------------------------------------------------------------------------
create table if not exists public.sharing_choices (
  person_id uuid primary key references public.profiles (person_id) on delete cascade,
  share_blood_group boolean not null default false,
  share_allergies boolean not null default false,
  share_medications boolean not null default false,
  share_conditions boolean not null default false,
  share_devices boolean not null default false,
  share_pregnancy boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Emergency card: a long random public token (two random UUIDs, 64 hex
-- characters, about 244 random bits). At most one active card per person;
-- a revoked card keeps its row with revoked_at set. No public read yet: the
-- stranger's page comes in phase C.
-- ---------------------------------------------------------------------------
create table if not exists public.emergency_cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  public_token text not null unique
    default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
    check (public_token ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (revoked_at is null or revoked_at >= created_at)
);
create index if not exists emergency_cards_owner_idx on public.emergency_cards (owner_id);
create unique index if not exists emergency_cards_one_active_idx
  on public.emergency_cards (owner_id) where revoked_at is null;

-- ---------------------------------------------------------------------------
-- New profiles get their body and sharing rows at once, so the app only ever
-- updates them (and every sharing tick is false from the start).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.body_metrics (person_id) values (new.person_id)
  on conflict (person_id) do nothing;
  insert into public.sharing_choices (person_id) values (new.person_id)
  on conflict (person_id) do nothing;
  return new;
end;
$$;

drop trigger if exists profiles_create_rows on public.profiles;
create trigger profiles_create_rows
  after insert on public.profiles
  for each row execute function public.handle_new_profile();

-- ---------------------------------------------------------------------------
-- Timeline. Replaces 0001's log_profile_change(): one event for each step newly
-- added to profile_steps_completed. The body step and the essentials step get
-- their own events; any other step keeps "Profile step saved". Steps are saved
-- once, when the owner presses Next, so typing (saved as you go) never floods
-- the timeline.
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
          when 'body' then 'Body saved'
          when 'essentials' then 'Emergency essentials saved'
          else 'Profile step saved'
        end
      );
    end loop;
  end if;
  return new;
end;
$$;

-- The trigger itself is 0001's profiles_timeline; recreated so this file stands alone.
drop trigger if exists profiles_timeline on public.profiles;
create trigger profiles_timeline
  after update on public.profiles
  for each row execute function public.log_profile_change();

-- Timeline: a card made is written in the same transaction.
create or replace function public.log_card_made()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'card', 'emergency_cards', new.id, 'Emergency card made');
  return new;
end;
$$;

drop trigger if exists emergency_cards_timeline on public.emergency_cards;
create trigger emergency_cards_timeline
  after insert on public.emergency_cards
  for each row execute function public.log_card_made();

drop trigger if exists body_metrics_updated_at on public.body_metrics;
create trigger body_metrics_updated_at
  before update on public.body_metrics
  for each row execute function public.set_updated_at();

drop trigger if exists sharing_choices_updated_at on public.sharing_choices;
create trigger sharing_choices_updated_at
  before update on public.sharing_choices
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only (person_id = current_person_id()).
-- ---------------------------------------------------------------------------
alter table public.body_metrics enable row level security;
alter table public.sharing_choices enable row level security;
alter table public.emergency_cards enable row level security;

drop policy if exists body_metrics_select_own on public.body_metrics;
create policy body_metrics_select_own on public.body_metrics
  for select to authenticated using (person_id = public.current_person_id());

drop policy if exists body_metrics_insert_own on public.body_metrics;
create policy body_metrics_insert_own on public.body_metrics
  for insert to authenticated with check (person_id = public.current_person_id());

drop policy if exists body_metrics_update_own on public.body_metrics;
create policy body_metrics_update_own on public.body_metrics
  for update to authenticated using (person_id = public.current_person_id())
  with check (person_id = public.current_person_id());

drop policy if exists sharing_choices_select_own on public.sharing_choices;
create policy sharing_choices_select_own on public.sharing_choices
  for select to authenticated using (person_id = public.current_person_id());

drop policy if exists sharing_choices_insert_own on public.sharing_choices;
create policy sharing_choices_insert_own on public.sharing_choices
  for insert to authenticated with check (person_id = public.current_person_id());

drop policy if exists sharing_choices_update_own on public.sharing_choices;
create policy sharing_choices_update_own on public.sharing_choices
  for update to authenticated using (person_id = public.current_person_id())
  with check (person_id = public.current_person_id());

-- emergency_cards: the owner reads and makes their own. Nothing else for now.
drop policy if exists emergency_cards_select_own on public.emergency_cards;
create policy emergency_cards_select_own on public.emergency_cards
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists emergency_cards_insert_own on public.emergency_cards;
create policy emergency_cards_insert_own on public.emergency_cards
  for insert to authenticated with check (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only; guests have no access. On emergency_cards
-- the owner may insert owner_id only, so the token, created_at and revoked_at
-- always come from the database defaults and can't be chosen by the browser.
-- ---------------------------------------------------------------------------
revoke all on public.body_metrics, public.sharing_choices, public.emergency_cards from anon;
revoke all on public.emergency_cards from authenticated;

grant select, insert, update on public.body_metrics to authenticated;
grant select, insert, update on public.sharing_choices to authenticated;
grant select on public.emergency_cards to authenticated;
grant insert (owner_id) on public.emergency_cards to authenticated;

-- ---------------------------------------------------------------------------
-- Backfill: profiles made before this migration get their body and sharing
-- rows too. Re-runnable: on conflict do nothing.
-- ---------------------------------------------------------------------------
insert into public.body_metrics (person_id)
select p.person_id from public.profiles p
on conflict (person_id) do nothing;

insert into public.sharing_choices (person_id)
select p.person_id from public.profiles p
on conflict (person_id) do nothing;
