-- 0011 Phase C: make sure the response team contacts table is ready.
-- Re-runnable repair for a database where 0006 was not applied or was only
-- partly applied. Additive only. Needs 0001 and 0004. Apply in Supabase ->
-- SQL Editor (see db/README.md).

create table if not exists public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  first_name text not null,
  phone text not null,
  relationship text,
  kind text not null default 'contact'
    check (kind in ('contact', 'doctor', 'hospital', 'insurer')),
  alert_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If an older partial table exists, make sure every column the app uses exists.
alter table public.emergency_contacts
  add column if not exists owner_id uuid references public.profiles (person_id) on delete cascade;
alter table public.emergency_contacts add column if not exists first_name text;
alter table public.emergency_contacts add column if not exists phone text;
alter table public.emergency_contacts add column if not exists relationship text;
alter table public.emergency_contacts
  add column if not exists kind text not null default 'contact';
alter table public.emergency_contacts
  add column if not exists alert_order integer not null default 0;
alter table public.emergency_contacts
  add column if not exists created_at timestamptz not null default now();
alter table public.emergency_contacts
  add column if not exists updated_at timestamptz not null default now();

create index if not exists emergency_contacts_owner_order_idx
  on public.emergency_contacts (owner_id, alert_order);

alter table public.person_settings
  add column if not exists show_contact_on_card boolean not null default false;
alter table public.person_settings
  add column if not exists card_contact_id uuid references public.emergency_contacts (id) on delete set null;
alter table public.person_settings
  add column if not exists alone_check_in boolean not null default false;

drop trigger if exists emergency_contacts_updated_at on public.emergency_contacts;
create trigger emergency_contacts_updated_at
  before update on public.emergency_contacts
  for each row execute function public.set_updated_at();

alter table public.emergency_contacts enable row level security;

drop policy if exists emergency_contacts_select_own on public.emergency_contacts;
create policy emergency_contacts_select_own on public.emergency_contacts
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists emergency_contacts_insert_own on public.emergency_contacts;
create policy emergency_contacts_insert_own on public.emergency_contacts
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists emergency_contacts_update_own on public.emergency_contacts;
create policy emergency_contacts_update_own on public.emergency_contacts
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists emergency_contacts_delete_own on public.emergency_contacts;
create policy emergency_contacts_delete_own on public.emergency_contacts
  for delete to authenticated using (owner_id = public.current_person_id());

revoke all on public.emergency_contacts from anon;
revoke all on public.emergency_contacts from authenticated;
grant select, insert, update, delete on public.emergency_contacts to authenticated;
