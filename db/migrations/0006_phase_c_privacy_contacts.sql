-- 0006 Phase C: emergency contacts, the card contact choice and alone check-in,
-- plus the public card read with the optional emergency contact. Additive only.
-- Row-level security: a person can only read and write their own rows.
-- Needs 0003 (get_public_card and card_views) and 0004 (person_settings).
-- Re-runnable. Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Emergency contacts: contacts in alert order, plus the doctor, preferred
-- hospital and insurer entries. One row each, owned by one person.
-- ---------------------------------------------------------------------------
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
create index if not exists emergency_contacts_owner_order_idx
  on public.emergency_contacts (owner_id, alert_order);

-- ---------------------------------------------------------------------------
-- Settings additions: the contact on the card, which contact, and the alone
-- check-in switch. All start off.
-- ---------------------------------------------------------------------------
alter table public.person_settings
  add column if not exists show_contact_on_card boolean not null default false;
alter table public.person_settings
  add column if not exists card_contact_id uuid references public.emergency_contacts (id) on delete set null;
alter table public.person_settings
  add column if not exists alone_check_in boolean not null default false;

-- ---------------------------------------------------------------------------
-- updated_at: set on every update, as on the other tables.
-- ---------------------------------------------------------------------------
drop trigger if exists emergency_contacts_updated_at on public.emergency_contacts;
create trigger emergency_contacts_updated_at
  before update on public.emergency_contacts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only (owner_id = current_person_id()).
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Grants: signed-in owners only; guests have no access.
-- ---------------------------------------------------------------------------
revoke all on public.emergency_contacts from anon;
revoke all on public.emergency_contacts from authenticated;
grant select, insert, update, delete on public.emergency_contacts to authenticated;

-- ---------------------------------------------------------------------------
-- Public read: same as 0003, with one addition. When show_contact_on_card is
-- true and card_contact_id is set to one of the owner's contacts, the jsonb
-- adds contact: { first_name, phone }. Nothing else changes.
-- ---------------------------------------------------------------------------
create or replace function public.get_public_card(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_card public.emergency_cards%rowtype;
  v_profile public.profiles%rowtype;
  v_share public.sharing_choices%rowtype;
  v_settings public.person_settings%rowtype;
  v_contact public.emergency_contacts%rowtype;
  v_has_share boolean;
  v_first_name text;
  v_essentials jsonb := '[]'::jsonb;
  v_result jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  select * into v_card
  from public.emergency_cards c
  where c.public_token = p_token and c.revoked_at is null;

  if not found then
    return null;
  end if;

  insert into public.card_views (card_id) values (v_card.id);

  select * into v_profile
  from public.profiles p
  where p.person_id = v_card.owner_id;

  select i.full_name into v_first_name
  from public.identity_links l
  join public.identities i on i.user_id = l.user_id
  where l.person_id = v_card.owner_id;

  v_first_name := nullif(split_part(btrim(coalesce(v_first_name, '')), ' ', 1), '');

  select * into v_share
  from public.sharing_choices s
  where s.person_id = v_card.owner_id;
  v_has_share := found;

  if v_has_share and v_share.share_blood_group then
    v_essentials := v_essentials || jsonb_build_array(
      jsonb_build_object('key', 'blood_group', 'value', v_profile.blood_group)
    );
  end if;

  if v_has_share and v_share.share_allergies then
    v_essentials := v_essentials || jsonb_build_array(
      jsonb_build_object(
        'key', 'allergies',
        'status', v_profile.allergies_status,
        'names', coalesce(
          (select jsonb_agg(a.substance order by a.created_at)
           from public.allergies a where a.owner_id = v_card.owner_id),
          '[]'::jsonb
        )
      )
    );
  end if;

  if v_has_share and v_share.share_medications then
    v_essentials := v_essentials || jsonb_build_array(
      jsonb_build_object(
        'key', 'medications',
        'status', v_profile.medications_status,
        'names', coalesce(
          (select jsonb_agg(m.generic_name order by m.created_at)
           from public.medications m where m.owner_id = v_card.owner_id),
          '[]'::jsonb
        )
      )
    );
  end if;

  if v_has_share and v_share.share_conditions then
    v_essentials := v_essentials || jsonb_build_array(
      jsonb_build_object(
        'key', 'conditions',
        'status', v_profile.conditions_status,
        'names', coalesce(
          (select jsonb_agg(cn.name order by cn.created_at)
           from public.conditions cn where cn.owner_id = v_card.owner_id),
          '[]'::jsonb
        )
      )
    );
  end if;

  if v_has_share and v_share.share_devices then
    v_essentials := v_essentials || jsonb_build_array(
      jsonb_build_object(
        'key', 'devices',
        'status', v_profile.devices_status,
        'names', coalesce(
          (select jsonb_agg(d.kind order by d.created_at)
           from public.devices d where d.owner_id = v_card.owner_id),
          '[]'::jsonb
        )
      )
    );
  end if;

  if v_has_share and v_share.share_pregnancy then
    v_essentials := v_essentials || jsonb_build_array(
      jsonb_build_object('key', 'pregnancy', 'value', v_profile.pregnancy)
    );
  end if;

  v_result := jsonb_build_object(
    'first_name', v_first_name,
    'country', v_profile.home_country,
    'card_created_at', v_card.created_at,
    'essentials', v_essentials
  );

  select * into v_settings
  from public.person_settings ps
  where ps.person_id = v_card.owner_id;

  if found and v_settings.show_contact_on_card and v_settings.card_contact_id is not null then
    select * into v_contact
    from public.emergency_contacts ec
    where ec.id = v_settings.card_contact_id
      and ec.owner_id = v_card.owner_id;
    if found then
      v_result := v_result || jsonb_build_object(
        'contact',
        jsonb_build_object('first_name', v_contact.first_name, 'phone', v_contact.phone)
      );
    end if;
  end if;

  return v_result;
end;
$$;

revoke all on function public.get_public_card(text) from public;
grant execute on function public.get_public_card(text) to anon, authenticated;
