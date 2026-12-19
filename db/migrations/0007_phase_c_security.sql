-- 0007 Phase C: security events, recovery codes and the idle lock settings.
-- Additive only. Row-level security: a person can only read and write their own
-- rows. Needs 0004 (person_settings). Re-runnable. Apply in Supabase -> SQL Editor
-- (see db/README.md).

-- ---------------------------------------------------------------------------
-- Security activity: one row per sign-in, sign-out and security change. View
-- only: the app can add rows and read its own, never edit or delete them.
-- ---------------------------------------------------------------------------
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  kind text not null
    check (kind in (
      'sign_in',
      'sign_out',
      'two_step_on',
      'two_step_off',
      'recovery_used',
      'device_removed',
      'security_change'
    )),
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists security_events_owner_created_idx
  on public.security_events (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Recovery codes: one row per single-use code. Only a salted hash is stored;
-- used_at marks a code as spent. No delete grant: replacing codes marks the old
-- ones used.
-- ---------------------------------------------------------------------------
create table if not exists public.recovery_codes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists recovery_codes_owner_idx
  on public.recovery_codes (owner_id);

-- ---------------------------------------------------------------------------
-- Settings additions: idle lock, off by default, 5 minutes.
-- ---------------------------------------------------------------------------
alter table public.person_settings
  add column if not exists idle_lock boolean not null default false;
alter table public.person_settings
  add column if not exists idle_lock_minutes smallint not null default 5
    check (idle_lock_minutes between 1 and 120);

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only.
-- ---------------------------------------------------------------------------
alter table public.security_events enable row level security;
alter table public.recovery_codes enable row level security;

drop policy if exists security_events_select_own on public.security_events;
create policy security_events_select_own on public.security_events
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists security_events_insert_own on public.security_events;
create policy security_events_insert_own on public.security_events
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists recovery_codes_select_own on public.recovery_codes;
create policy recovery_codes_select_own on public.recovery_codes
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists recovery_codes_insert_own on public.recovery_codes;
create policy recovery_codes_insert_own on public.recovery_codes
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists recovery_codes_update_own on public.recovery_codes;
create policy recovery_codes_update_own on public.recovery_codes
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only; guests have no access. security_events has no
-- update or delete grant; recovery_codes has no delete grant.
-- ---------------------------------------------------------------------------
revoke all on public.security_events, public.recovery_codes from anon;
revoke all on public.security_events, public.recovery_codes from authenticated;
grant select, insert on public.security_events to authenticated;
grant select, insert, update on public.recovery_codes to authenticated;
