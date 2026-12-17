-- 0001 Phase B: identity kept apart from health data, profile, the six essentials,
-- consent and the one timeline. Row-level security: a person can only read and
-- write their own rows. Apply in Supabase -> SQL Editor (see db/README.md).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Identity, kept in its own place: name, email, photo, exact date of birth.
-- ---------------------------------------------------------------------------
create table if not exists public.identities (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  photo_url text,
  date_of_birth date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The only place the sign-in account and the random person identifier meet.
-- Readable only by the database functions below (no API policies; grants revoked).
create table if not exists public.identity_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  person_id uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profile: a person without their name. Birth month and year only.
-- Blood group and pregnancy live here; the other four essentials have a table
-- each and a status (none / listed / not answered) here.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  person_id uuid primary key references public.identity_links (person_id) on delete cascade,
  birth_month smallint check (birth_month between 1 and 12),
  birth_year smallint check (birth_year between 1900 and 2100),
  sex text not null default 'not_answered'
    check (sex in ('female', 'male', 'intersex', 'prefer_not_to_say', 'not_answered')),
  home_country text not null default 'NG',
  units text not null default 'metric' check (units in ('metric', 'us', 'si')),
  language text not null default 'en',
  profile_steps_completed text[] not null default '{}',
  blood_group text not null default 'not_answered'
    check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'not_known', 'not_answered')),
  pregnancy text not null default 'not_answered'
    check (pregnancy in ('yes', 'no', 'not_answered')),
  allergies_status text not null default 'not_answered'
    check (allergies_status in ('none', 'listed', 'not_answered')),
  medications_status text not null default 'not_answered'
    check (medications_status in ('none', 'listed', 'not_answered')),
  conditions_status text not null default 'not_answered'
    check (conditions_status in ('none', 'listed', 'not_answered')),
  devices_status text not null default 'not_answered'
    check (devices_status in ('none', 'listed', 'not_answered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The six essentials: allergies, medicines, conditions, devices (the other two are on profiles).
create table if not exists public.allergies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  substance text not null,
  coded_substance text,
  reaction text,
  severity text not null default 'unknown'
    check (severity in ('mild', 'moderate', 'severe', 'unknown')),
  recognised boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists allergies_owner_idx on public.allergies (owner_id);

create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  generic_name text not null,
  atc_code text,
  dose text,
  frequency text,
  as_needed boolean not null default false,
  started date,
  stopped date,
  rescue boolean not null default false,
  recognised boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists medications_owner_idx on public.medications (owner_id);

create table if not exists public.conditions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  name text not null,
  code text,
  since date,
  resolved date,
  kind text not null default 'current' check (kind in ('current', 'past')),
  created_at timestamptz not null default now()
);
create index if not exists conditions_owner_idx on public.conditions (owner_id);

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  kind text not null,
  since date,
  created_at timestamptz not null default now()
);
create index if not exists devices_owner_idx on public.devices (owner_id);

-- ---------------------------------------------------------------------------
-- Consent: what was agreed, the wording version, region, when, withdrawn when.
-- ---------------------------------------------------------------------------
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  kind text not null default 'account_and_privacy',
  wording_version text not null,
  region text,
  agreed_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  unique (owner_id, kind)
);

-- ---------------------------------------------------------------------------
-- The one timeline: every event, newest first, written by triggers.
-- ---------------------------------------------------------------------------
create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null,
  source_table text,
  source_id uuid,
  summary text
);
create index if not exists timeline_events_owner_at_idx on public.timeline_events (owner_id, at desc);

-- ---------------------------------------------------------------------------
-- Functions the data rules use
-- ---------------------------------------------------------------------------

-- The caller's random person identifier (one lookup, evaluated once per query).
create or replace function public.current_person_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select l.person_id from public.identity_links l where l.user_id = auth.uid()
$$;

-- Has the signed-in owner agreed to the consent wording? (Used after sign-in.)
create or replace function public.has_consented()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.consents c
    where c.owner_id = public.current_person_id() and c.withdrawn_at is null
  )
$$;

-- New sign-in: create the identity row, the random person link and an empty profile.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_person uuid;
begin
  insert into public.identities (user_id, full_name, email, photo_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (user_id) do nothing;

  insert into public.identity_links (user_id) values (new.id)
  on conflict (user_id) do nothing;

  select person_id into new_person from public.identity_links where user_id = new.id;

  insert into public.profiles (person_id) values (new_person)
  on conflict (person_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Timeline: a consent given is written in the same transaction.
create or replace function public.log_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (new.owner_id, 'consent', 'consents', new.id, 'Consent agreed');
  return new;
end;
$$;

drop trigger if exists consents_timeline on public.consents;
create trigger consents_timeline
  after insert on public.consents
  for each row execute function public.log_consent();

-- Timeline: a profile step saved is written in the same transaction.
create or replace function public.log_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.profile_steps_completed is distinct from old.profile_steps_completed then
    insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
    values (new.person_id, 'profile', 'profiles', new.person_id, 'Profile step saved');
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_timeline on public.profiles;
create trigger profiles_timeline
  after update on public.profiles
  for each row execute function public.log_profile_change();

drop trigger if exists identities_updated_at on public.identities;
create trigger identities_updated_at
  before update on public.identities
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: a person can only read and write their own rows.
-- ---------------------------------------------------------------------------
alter table public.identities enable row level security;
alter table public.identity_links enable row level security;
alter table public.profiles enable row level security;
alter table public.allergies enable row level security;
alter table public.medications enable row level security;
alter table public.conditions enable row level security;
alter table public.devices enable row level security;
alter table public.consents enable row level security;
alter table public.timeline_events enable row level security;

-- identities: own row only (keyed by the sign-in account).
drop policy if exists identities_select_own on public.identities;
create policy identities_select_own on public.identities
  for select to authenticated using (user_id = auth.uid());

drop policy if exists identities_insert_own on public.identities;
create policy identities_insert_own on public.identities
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists identities_update_own on public.identities;
create policy identities_update_own on public.identities
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- profiles: own row only (keyed by the random person identifier).
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (person_id = public.current_person_id());

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (person_id = public.current_person_id());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (person_id = public.current_person_id())
  with check (person_id = public.current_person_id());

drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_delete_own on public.profiles
  for delete to authenticated using (person_id = public.current_person_id());

-- allergies, medications, conditions, devices: own rows only.
drop policy if exists allergies_own on public.allergies;
create policy allergies_own on public.allergies
  for all to authenticated
  using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists medications_own on public.medications;
create policy medications_own on public.medications
  for all to authenticated
  using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists conditions_own on public.conditions;
create policy conditions_own on public.conditions
  for all to authenticated
  using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists devices_own on public.devices;
create policy devices_own on public.devices
  for all to authenticated
  using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

-- consents: own rows; withdrawn by updating withdrawn_at, never deleted by the app.
drop policy if exists consents_select_own on public.consents;
create policy consents_select_own on public.consents
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists consents_insert_own on public.consents;
create policy consents_insert_own on public.consents
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists consents_update_own on public.consents;
create policy consents_update_own on public.consents
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

-- timeline_events: own rows, new rows only (the log cannot be edited).
drop policy if exists timeline_select_own on public.timeline_events;
create policy timeline_select_own on public.timeline_events
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists timeline_insert_own on public.timeline_events;
create policy timeline_insert_own on public.timeline_events
  for insert to authenticated with check (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only. Guests have no access to these tables.
-- identity_links has no API access at all; only the functions above read it.
-- ---------------------------------------------------------------------------
revoke all on public.identities, public.identity_links, public.profiles,
  public.allergies, public.medications, public.conditions, public.devices,
  public.consents, public.timeline_events from anon;
revoke all on public.identity_links from authenticated;

grant select, insert, update on public.identities to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.allergies to authenticated;
grant select, insert, update, delete on public.medications to authenticated;
grant select, insert, update, delete on public.conditions to authenticated;
grant select, insert, update, delete on public.devices to authenticated;
grant select, insert, update on public.consents to authenticated;
grant select, insert on public.timeline_events to authenticated;

revoke all on function public.current_person_id() from public;
grant execute on function public.current_person_id() to authenticated;
revoke all on function public.has_consented() from public;
grant execute on function public.has_consented() to authenticated;

-- ---------------------------------------------------------------------------
-- Backfill: anyone already in auth.users before this migration ran (for
-- example a sign-in tested before the SQL was applied) also gets their
-- identity row, random person link and empty profile. Re-runnable: the same
-- inserts with on conflict do nothing.
-- ---------------------------------------------------------------------------
insert into public.identities (user_id, full_name, email, photo_url)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
  u.email,
  coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
from auth.users u
on conflict (user_id) do nothing;

insert into public.identity_links (user_id)
select u.id
from auth.users u
on conflict (user_id) do nothing;

insert into public.profiles (person_id)
select l.person_id
from public.identity_links l
join auth.users u on u.id = l.user_id
on conflict (person_id) do nothing;
