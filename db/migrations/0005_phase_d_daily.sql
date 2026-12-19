-- 0005 Phase D: the daily logs, activity and meals, for the quick log.
-- Additive only. Row-level security: a person can only read and write their
-- own rows. No timeline trigger: not every log is written to the timeline.
-- Needs 0001. Re-runnable. Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Activity log: one row per activity entry (for example run, walk, cycle).
-- Numbers are optional: when a value could not be read or worked out, it is
-- null, never a made-up zero. All numbers are non-negative.
-- ---------------------------------------------------------------------------
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  activity text not null,
  distance_km numeric(6, 2) check (distance_km is null or distance_km >= 0),
  duration_s integer check (duration_s is null or duration_s >= 0),
  pace_s_per_km integer check (pace_s_per_km is null or pace_s_per_km >= 0),
  kcal integer check (kcal is null or kcal >= 0),
  source_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists activity_log_owner_created_idx
  on public.activity_log (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Meal log: one row per food entry. Energy and macronutrients are optional
-- and non-negative; source_text keeps the sentence the owner wrote.
-- ---------------------------------------------------------------------------
create table if not exists public.meal_log (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  description text not null,
  kcal integer check (kcal is null or kcal >= 0),
  protein_g numeric(6, 1) check (protein_g is null or protein_g >= 0),
  carbs_g numeric(6, 1) check (carbs_g is null or carbs_g >= 0),
  fat_g numeric(6, 1) check (fat_g is null or fat_g >= 0),
  source_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists meal_log_owner_created_idx
  on public.meal_log (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at: set on every update, as on the other tables.
-- ---------------------------------------------------------------------------
drop trigger if exists activity_log_updated_at on public.activity_log;
create trigger activity_log_updated_at
  before update on public.activity_log
  for each row execute function public.set_updated_at();

drop trigger if exists meal_log_updated_at on public.meal_log;
create trigger meal_log_updated_at
  before update on public.meal_log
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only (owner_id = current_person_id()).
-- ---------------------------------------------------------------------------
alter table public.activity_log enable row level security;
alter table public.meal_log enable row level security;

drop policy if exists activity_log_select_own on public.activity_log;
create policy activity_log_select_own on public.activity_log
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists activity_log_insert_own on public.activity_log;
create policy activity_log_insert_own on public.activity_log
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists activity_log_update_own on public.activity_log;
create policy activity_log_update_own on public.activity_log
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists activity_log_delete_own on public.activity_log;
create policy activity_log_delete_own on public.activity_log
  for delete to authenticated using (owner_id = public.current_person_id());

drop policy if exists meal_log_select_own on public.meal_log;
create policy meal_log_select_own on public.meal_log
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists meal_log_insert_own on public.meal_log;
create policy meal_log_insert_own on public.meal_log
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists meal_log_update_own on public.meal_log;
create policy meal_log_update_own on public.meal_log
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists meal_log_delete_own on public.meal_log;
create policy meal_log_delete_own on public.meal_log
  for delete to authenticated using (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only; guests have no access.
-- ---------------------------------------------------------------------------
revoke all on public.activity_log, public.meal_log from anon;
revoke all on public.activity_log, public.meal_log from authenticated;
grant select, insert, update, delete on public.activity_log, public.meal_log to authenticated;
