-- 0013 Phase C: emergency card access control. Additive only. Row-level security
-- is on for team_invites; the owner can read and make their own invites, while
-- the security-definer functions let guests read a confirmed team card and
-- respond to an invite. Needs 0003, 0006 and 0010. Re-runnable. Apply in
-- Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Settings: who can see the medical details on the card. Protected is the
-- default. Open restores the stranger's card view from 0006.
-- ---------------------------------------------------------------------------
alter table public.person_settings
  add column if not exists card_visibility text not null default 'protected'
    check (card_visibility in ('protected', 'open'));

-- ---------------------------------------------------------------------------
-- Card openings: keep a short detail line, such as "Response team", alongside
-- the opening row. Existing rows keep null.
-- ---------------------------------------------------------------------------
alter table public.card_views
  add column if not exists detail text;

-- ---------------------------------------------------------------------------
-- Response team invites: one link per contact invite. The token is 64 random
-- hex characters. The contact confirms or removes themselves with the link;
-- the owner can read and make their own invites.
-- ---------------------------------------------------------------------------
create table if not exists public.team_invites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  contact_id uuid not null references public.emergency_contacts (id) on delete cascade,
  token text not null unique
    default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
    check (token ~ '^[0-9a-f]{64}$'),
  status text not null default 'invited'
    check (status in ('invited', 'confirmed', 'removed')),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists team_invites_owner_created_idx
  on public.team_invites (owner_id, created_at desc);
create index if not exists team_invites_contact_idx
  on public.team_invites (contact_id);

drop trigger if exists team_invites_updated_at on public.team_invites;
create trigger team_invites_updated_at
  before update on public.team_invites
  for each row execute function public.set_updated_at();

alter table public.team_invites enable row level security;

drop policy if exists team_invites_select_own on public.team_invites;
create policy team_invites_select_own on public.team_invites
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists team_invites_insert_own on public.team_invites;
create policy team_invites_insert_own on public.team_invites
  for insert to authenticated
  with check (
    owner_id = public.current_person_id()
    and exists (
      select 1 from public.emergency_contacts ec
      where ec.id = contact_id and ec.owner_id = public.current_person_id()
    )
  );

revoke all on public.team_invites from anon;
revoke all on public.team_invites from authenticated;
grant select on public.team_invites to authenticated;
grant insert (owner_id, contact_id) on public.team_invites to authenticated;

-- ---------------------------------------------------------------------------
-- Read an invite link. Guests can see only the invite status and the first
-- names needed to show the invite screen.
-- ---------------------------------------------------------------------------
create or replace function public.get_team_invite(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_invite public.team_invites%rowtype;
  v_contact public.emergency_contacts%rowtype;
  v_full_name text;
  v_owner_first_name text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  select * into v_invite
  from public.team_invites
  where token = p_token;

  if not found then
    return null;
  end if;

  select * into v_contact
  from public.emergency_contacts
  where id = v_invite.contact_id and owner_id = v_invite.owner_id;

  select i.full_name into v_full_name
  from public.identity_links l
  join public.identities i on i.user_id = l.user_id
  where l.person_id = v_invite.owner_id;

  v_owner_first_name := nullif(split_part(btrim(coalesce(v_full_name, '')), ' ', 1), '');

  return jsonb_build_object(
    'status', v_invite.status,
    'owner_first_name', v_owner_first_name,
    'contact_first_name', case when v_contact.id is not null then v_contact.first_name else null end,
    'responded_at', v_invite.responded_at,
    'created_at', v_invite.created_at
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Confirm or remove a response team invite. A removed invite stays removed;
-- the owner makes a new link to invite that contact again.
-- ---------------------------------------------------------------------------
create or replace function public.respond_to_team_invite(p_token text, p_response text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_invite public.team_invites%rowtype;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'invalid');
  end if;

  if p_response is null or p_response not in ('confirmed', 'removed') then
    return jsonb_build_object('status', 'invalid');
  end if;

  select * into v_invite
  from public.team_invites
  where token = p_token;

  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;

  if v_invite.status = 'removed' then
    return jsonb_build_object('status', 'removed');
  end if;

  update public.team_invites
  set status = p_response,
      responded_at = now()
  where id = v_invite.id
  returning * into v_invite;

  return jsonb_build_object('status', v_invite.status, 'responded_at', v_invite.responded_at);
end;
$$;

-- ---------------------------------------------------------------------------
-- Public card read. The card opening is always logged. When the owner chose
-- Protected, the stranger gets no name, no contact and no medical details:
-- only the country, card date, protected flag and whether anything is ticked.
-- When the owner chose Open, this is exactly the 0006 payload.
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
  v_has_settings boolean;
  v_visibility text := 'protected';
  v_has_tick boolean;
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

  select * into v_settings
  from public.person_settings ps
  where ps.person_id = v_card.owner_id;
  v_has_settings := found;
  if v_has_settings and v_settings.card_visibility in ('protected', 'open') then
    v_visibility := v_settings.card_visibility;
  end if;

  v_has_tick := v_has_share and (
    coalesce(v_share.share_blood_group, false)
    or coalesce(v_share.share_allergies, false)
    or coalesce(v_share.share_medications, false)
    or coalesce(v_share.share_conditions, false)
    or coalesce(v_share.share_devices, false)
    or coalesce(v_share.share_pregnancy, false)
  );

  if v_visibility = 'protected' then
    return jsonb_build_object(
      'first_name', null,
      'country', v_profile.home_country,
      'card_created_at', v_card.created_at,
      'essentials', '[]'::jsonb,
      'protected', true,
      'has_essentials', v_has_tick
    );
  end if;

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

  if v_has_settings and v_settings.show_contact_on_card and v_settings.card_contact_id is not null then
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

-- ---------------------------------------------------------------------------
-- Response team card read. Only a confirmed invite token returns the open
-- card payload for that owner. Each opening logs a card_views row with detail
-- "Response team". Otherwise null.
-- ---------------------------------------------------------------------------
create or replace function public.get_team_card(p_team_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_invite public.team_invites%rowtype;
  v_card public.emergency_cards%rowtype;
  v_profile public.profiles%rowtype;
  v_share public.sharing_choices%rowtype;
  v_settings public.person_settings%rowtype;
  v_contact public.emergency_contacts%rowtype;
  v_has_share boolean;
  v_has_settings boolean;
  v_first_name text;
  v_essentials jsonb := '[]'::jsonb;
  v_result jsonb;
begin
  if p_team_token is null or p_team_token !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  select * into v_invite
  from public.team_invites
  where token = p_team_token and status = 'confirmed';

  if not found then
    return null;
  end if;

  select * into v_card
  from public.emergency_cards c
  where c.owner_id = v_invite.owner_id and c.revoked_at is null;

  if not found then
    return null;
  end if;

  insert into public.card_views (card_id, detail)
  values (v_card.id, 'Response team');

  select * into v_profile
  from public.profiles p
  where p.person_id = v_invite.owner_id;

  select i.full_name into v_first_name
  from public.identity_links l
  join public.identities i on i.user_id = l.user_id
  where l.person_id = v_invite.owner_id;

  v_first_name := nullif(split_part(btrim(coalesce(v_first_name, '')), ' ', 1), '');

  select * into v_share
  from public.sharing_choices s
  where s.person_id = v_invite.owner_id;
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
           from public.allergies a where a.owner_id = v_invite.owner_id),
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
           from public.medications m where m.owner_id = v_invite.owner_id),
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
           from public.conditions cn where cn.owner_id = v_invite.owner_id),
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
           from public.devices d where d.owner_id = v_invite.owner_id),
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
  where ps.person_id = v_invite.owner_id;
  v_has_settings := found;

  if v_has_settings and v_settings.show_contact_on_card and v_settings.card_contact_id is not null then
    select * into v_contact
    from public.emergency_contacts ec
    where ec.id = v_settings.card_contact_id
      and ec.owner_id = v_invite.owner_id;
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

-- ---------------------------------------------------------------------------
-- Function grants: guests and signed-in users can open a confirmed team card,
-- read an invite and respond to it. Public card read stays as before.
-- ---------------------------------------------------------------------------
revoke all on function public.get_public_card(text) from public;
revoke all on function public.get_team_invite(text) from public;
revoke all on function public.respond_to_team_invite(text, text) from public;
revoke all on function public.get_team_card(text) from public;

grant execute on function public.get_public_card(text) to anon, authenticated;
grant execute on function public.get_team_invite(text) to anon, authenticated;
grant execute on function public.respond_to_team_invite(text, text) to anon, authenticated;
grant execute on function public.get_team_card(text) to anon, authenticated;
