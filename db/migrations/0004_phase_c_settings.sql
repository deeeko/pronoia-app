-- 0004 Phase C: settings for one person, plus the rows made for every profile.
-- Additive only. Row-level security: a person can only read and write their own
-- row. Needs 0002 (handle_new_profile and set_updated_at). Re-runnable.
-- Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Settings: one row per person. Every choice starts at the safe default.
-- current_country is null when automatic. Units default to following the home
-- country. Email reminders start on, though sending is not switched on yet.
-- ---------------------------------------------------------------------------
create table if not exists public.person_settings (
  person_id uuid primary key references public.profiles (person_id) on delete cascade,
  spoken_replies text not null default 'emergencies'
    check (spoken_replies in ('everywhere', 'emergencies', 'off')),
  voice_speed numeric(3, 1) not null default 1.0
    check (voice_speed between 0.5 and 2.0),
  listening boolean not null default false,
  current_country text,
  unit_lab text not null default 'home'
    check (unit_lab in ('home', 'si', 'conventional')),
  unit_body text not null default 'home'
    check (unit_body in ('home', 'metric', 'imperial')),
  unit_distance text not null default 'home'
    check (unit_distance in ('home', 'metric', 'imperial')),
  unit_temperature text not null default 'home'
    check (unit_temperature in ('home', 'c', 'f')),
  goal text not null default 'maintain'
    check (goal in ('lose', 'maintain', 'gain')),
  one_action boolean not null default true,
  reminder_recovery boolean not null default true,
  reminder_essentials boolean not null default true,
  reminder_card boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- New profiles get their body, sharing and settings rows at once, so the app
-- only ever updates them.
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
  insert into public.person_settings (person_id) values (new.person_id)
  on conflict (person_id) do nothing;
  return new;
end;
$$;

drop trigger if exists profiles_create_rows on public.profiles;
create trigger profiles_create_rows
  after insert on public.profiles
  for each row execute function public.handle_new_profile();

-- ---------------------------------------------------------------------------
-- updated_at: set on every update, as on the other tables.
-- ---------------------------------------------------------------------------
drop trigger if exists person_settings_updated_at on public.person_settings;
create trigger person_settings_updated_at
  before update on public.person_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: own row only (person_id = current_person_id()).
-- ---------------------------------------------------------------------------
alter table public.person_settings enable row level security;

drop policy if exists person_settings_select_own on public.person_settings;
create policy person_settings_select_own on public.person_settings
  for select to authenticated using (person_id = public.current_person_id());

drop policy if exists person_settings_insert_own on public.person_settings;
create policy person_settings_insert_own on public.person_settings
  for insert to authenticated with check (person_id = public.current_person_id());

drop policy if exists person_settings_update_own on public.person_settings;
create policy person_settings_update_own on public.person_settings
  for update to authenticated using (person_id = public.current_person_id())
  with check (person_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only; guests have no access. No delete grant: the
-- row lives and goes with the profile.
-- ---------------------------------------------------------------------------
revoke all on public.person_settings from anon;
revoke all on public.person_settings from authenticated;
grant select, insert, update on public.person_settings to authenticated;

-- ---------------------------------------------------------------------------
-- Backfill: profiles made before this migration get their settings row too.
-- Re-runnable: on conflict do nothing.
-- ---------------------------------------------------------------------------
insert into public.person_settings (person_id)
select p.person_id from public.profiles p
on conflict (person_id) do nothing;
