-- 0008 Phase D: the owner's own foods for Meals and the quick log.
-- Additive only. Row-level security: a person can only read and write their
-- own rows. No timeline trigger: not every food change is written to the timeline.
-- Needs 0001. Re-runnable. Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Custom foods: one row per food the owner adds. Calories are required and
-- non-negative; portion label, portion grams and macros are optional. Missing
-- macros stay null, never a made-up zero.
-- ---------------------------------------------------------------------------
create table if not exists public.custom_foods (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  portion_label text,
  portion_grams numeric(6, 1) check (portion_grams is null or portion_grams >= 0),
  kcal integer not null check (kcal >= 0),
  protein_g numeric(6, 1) check (protein_g is null or protein_g >= 0),
  carbs_g numeric(6, 1) check (carbs_g is null or carbs_g >= 0),
  fat_g numeric(6, 1) check (fat_g is null or fat_g >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists custom_foods_owner_created_idx
  on public.custom_foods (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at: set on every update, as on the other tables.
-- ---------------------------------------------------------------------------
drop trigger if exists custom_foods_updated_at on public.custom_foods;
create trigger custom_foods_updated_at
  before update on public.custom_foods
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only (owner_id = current_person_id()).
-- ---------------------------------------------------------------------------
alter table public.custom_foods enable row level security;

drop policy if exists custom_foods_select_own on public.custom_foods;
create policy custom_foods_select_own on public.custom_foods
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists custom_foods_insert_own on public.custom_foods;
create policy custom_foods_insert_own on public.custom_foods
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists custom_foods_update_own on public.custom_foods;
create policy custom_foods_update_own on public.custom_foods
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists custom_foods_delete_own on public.custom_foods;
create policy custom_foods_delete_own on public.custom_foods
  for delete to authenticated using (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only; guests have no access.
-- ---------------------------------------------------------------------------
revoke all on public.custom_foods from anon;
revoke all on public.custom_foods from authenticated;
grant select, insert, update, delete on public.custom_foods to authenticated;
