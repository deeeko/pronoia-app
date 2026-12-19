-- 0021 Phase C: lab results. Additive and re-runnable. Needs all migrations
-- through 0020. Apply in Supabase -> SQL Editor (see db/README.md).
--
-- Values are stored in the canonical unit for each marker. The app converts
-- from the unit the owner enters and converts back for display using the
-- owner's unit_lab setting or home country. The fixed marker/unit pairs below
-- are the only ones accepted by the table.

create table if not exists public.lab_results (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  marker text not null,
  value numeric(10, 3) not null,
  unit text not null,
  taken_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (marker = 'albumin' and unit = 'g/L') or
    (marker = 'creatinine' and unit = 'µmol/L') or
    (marker = 'glucose' and unit = 'mmol/L') or
    (marker = 'crp' and unit = 'mg/L') or
    (marker = 'lymphocytes' and unit = '%') or
    (marker = 'mcv' and unit = 'fL') or
    (marker = 'rdw' and unit = '%') or
    (marker = 'alp' and unit = 'U/L') or
    (marker = 'wbc' and unit = '10^9/L') or
    (marker = 'haemoglobin' and unit = 'g/L') or
    (marker = 'hba1c' and unit = '%') or
    (marker = 'total_cholesterol' and unit = 'mmol/L') or
    (marker = 'ldl' and unit = 'mmol/L') or
    (marker = 'hdl' and unit = 'mmol/L') or
    (marker = 'triglycerides' and unit = 'mmol/L') or
    (marker = 'egfr' and unit = 'mL/min/1.73m²') or
    (marker = 'alt' and unit = 'U/L') or
    (marker = 'tsh' and unit = 'mIU/L') or
    (marker = 'vitamin_d' and unit = 'nmol/L') or
    (marker = 'ferritin' and unit = 'µg/L')
  )
);

create index if not exists lab_results_owner_taken_idx
  on public.lab_results (owner_id, taken_on desc);

drop trigger if exists lab_results_updated_at on public.lab_results;
create trigger lab_results_updated_at
  before update on public.lab_results
  for each row execute function public.set_updated_at();

-- One timeline row for each saved result change. Deleting a row leaves the
-- history in place. The timeline filter already has lab_report.
create or replace function public.log_lab_result_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
  values (
    new.owner_id,
    'lab_report',
    'lab_results',
    new.id,
    case when tg_op = 'INSERT' then 'Lab result added' else 'Lab result changed' end
  );
  return new;
end;
$$;

drop trigger if exists lab_results_timeline on public.lab_results;
create trigger lab_results_timeline
  after insert or update on public.lab_results
  for each row execute function public.log_lab_result_event();

revoke all on function public.log_lab_result_event() from public, anon;
grant execute on function public.log_lab_result_event() to authenticated;

-- Row-level security: own rows only (owner_id = current_person_id()).
alter table public.lab_results enable row level security;
alter table public.lab_results force row level security;

drop policy if exists lab_results_select_own on public.lab_results;
create policy lab_results_select_own on public.lab_results
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists lab_results_insert_own on public.lab_results;
create policy lab_results_insert_own on public.lab_results
  for insert to authenticated with check (owner_id = public.current_person_id());

drop policy if exists lab_results_update_own on public.lab_results;
create policy lab_results_update_own on public.lab_results
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists lab_results_delete_own on public.lab_results;
create policy lab_results_delete_own on public.lab_results
  for delete to authenticated using (owner_id = public.current_person_id());

-- Grants: signed-in owners only; guests have no access.
revoke all on public.lab_results from public, anon, authenticated;
grant select, insert, update, delete on public.lab_results to authenticated;
