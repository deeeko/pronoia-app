-- 0015 Phase C: doctor links, doctor record requests and the doctor record
-- summary. Additive only. RLS is enabled and forced on both new tables.
-- Needs all migrations through 0014. Re-runnable. Apply in Supabase -> SQL
-- Editor (see db/README.md).
--
-- Functions added here:
--   create_doctor_link(text)                         authenticated only
--   get_doctor_link_status(text)                     anon, authenticated
--   redeem_doctor_code(text, text)                   anon, authenticated
--   request_record(text, text, text, text, text)     anon, authenticated

-- ---------------------------------------------------------------------------
-- Doctor links: one live link per owner. A six-digit code is stored only as a
-- salted hash. The link lasts 15 minutes, works once and locks after five
-- wrong tries. The owner can cancel it with revoked_at.
-- ---------------------------------------------------------------------------
create table if not exists public.doctor_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  token text not null unique
    default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
    check (token ~ '^[0-9a-f]{64}$'),
  label text,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  failed_attempts integer not null default 0,
  locked_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists doctor_links_owner_created_idx
  on public.doctor_links (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Doctor requests: a public request form creates one row for the owner. The
-- owner reads their own requests in Settings > Privacy and replies by email
-- themselves; this app does not send email.
-- ---------------------------------------------------------------------------
create table if not exists public.doctor_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  doctor_name text,
  clinic text,
  email text,
  message text,
  created_at timestamptz not null default now()
);
create index if not exists doctor_requests_owner_created_idx
  on public.doctor_requests (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only. Owners read their links and requests and
-- may cancel a link by updating revoked_at only.
-- ---------------------------------------------------------------------------
alter table public.doctor_links enable row level security;
alter table public.doctor_links force row level security;
alter table public.doctor_requests enable row level security;
alter table public.doctor_requests force row level security;

drop policy if exists doctor_links_select_own on public.doctor_links;
create policy doctor_links_select_own on public.doctor_links
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists doctor_links_update_own on public.doctor_links;
create policy doctor_links_update_own on public.doctor_links
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists doctor_requests_select_own on public.doctor_requests;
create policy doctor_requests_select_own on public.doctor_requests
  for select to authenticated using (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: no guest table access. The owner can read links (not the code hash)
-- and cancel a link; requests are written by request_record().
-- ---------------------------------------------------------------------------
revoke all on public.doctor_links, public.doctor_requests from anon;
revoke all on public.doctor_links, public.doctor_requests from authenticated;
grant select (id, owner_id, token, label, expires_at, used_at, failed_attempts, locked_at, revoked_at, created_at)
  on public.doctor_links to authenticated;
grant update (revoked_at) on public.doctor_links to authenticated;
grant select on public.doctor_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Create a fresh doctor link for the signed-in owner. Unused links are
-- cancelled first. The six digits are returned once; only the salted hash is
-- kept. A link lasts 15 minutes.
-- ---------------------------------------------------------------------------
create or replace function public.create_doctor_link(p_label text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_owner uuid;
  v_bytes bytea;
  v_code text;
  v_salt text;
  v_hash text;
  v_expires timestamptz := now() + interval '15 minutes';
  v_id uuid;
  v_token text;
  v_label text;
begin
  v_owner := public.current_person_id();
  if v_owner is null then
    return null;
  end if;

  v_label := nullif(left(btrim(coalesce(p_label, '')), 120), '');

  update public.doctor_links
  set revoked_at = now()
  where owner_id = v_owner
    and revoked_at is null
    and used_at is null;

  v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_code := lpad((
    (
      (get_byte(v_bytes, 0)::bigint * 16777216)
      + (get_byte(v_bytes, 1)::bigint * 65536)
      + (get_byte(v_bytes, 2)::bigint * 256)
      + get_byte(v_bytes, 3)::bigint
    ) % 1000000
  )::text, 6, '0');

  v_salt := substr(
    encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'),
    1,
    32
  );
  v_hash := encode(
    sha256(convert_to('v1:' || v_salt || ':' || v_code, 'UTF8')),
    'hex'
  );

  insert into public.doctor_links (owner_id, label, code_hash, expires_at)
  values (v_owner, v_label, 'v1$' || v_salt || '$' || v_hash, v_expires)
  returning id, token into v_id, v_token;

  return jsonb_build_object(
    'id', v_id,
    'token', v_token,
    'code', v_code,
    'expires_at', v_expires,
    'label', v_label
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Link state for the public page: active, locked, used or expired/cancelled.
-- Never returns record data.
-- ---------------------------------------------------------------------------
create or replace function public.get_doctor_link_status(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_link public.doctor_links%rowtype;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'expired');
  end if;

  select * into v_link
  from public.doctor_links
  where token = p_token;

  if not found then
    return jsonb_build_object('status', 'expired');
  end if;

  if v_link.used_at is not null then
    return jsonb_build_object('status', 'used');
  end if;

  if v_link.revoked_at is not null or v_link.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  if v_link.locked_at is not null then
    return jsonb_build_object('status', 'locked');
  end if;

  return jsonb_build_object('status', 'active');
end;
$$;

-- ---------------------------------------------------------------------------
-- Redeem a doctor link code. Wrong tries count on this link; five locks it.
-- A valid code is marked used, writes the owner's access log and returns the
-- record summary used to build the handover. Expired, cancelled and used links
-- return their status without touching the code.
-- ---------------------------------------------------------------------------
create or replace function public.redeem_doctor_code(p_token text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_link public.doctor_links%rowtype;
  v_code text;
  v_salt text;
  v_expected text;
  v_owner uuid;
  v_profile public.profiles%rowtype;
  v_full_name text;
  v_dob date;
  v_body public.body_metrics%rowtype;
  v_allergies jsonb;
  v_medications jsonb;
  v_conditions jsonb;
  v_devices jsonb;
  v_contacts jsonb;
  v_failed integer;
  v_locked timestamptz;
  v_record jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'expired');
  end if;

  select * into v_link
  from public.doctor_links
  where token = p_token;

  if not found then
    return jsonb_build_object('status', 'expired');
  end if;

  if v_link.used_at is not null then
    return jsonb_build_object('status', 'used');
  end if;

  if v_link.revoked_at is not null or v_link.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  if v_link.locked_at is not null then
    return jsonb_build_object('status', 'locked');
  end if;

  v_code := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
  v_salt := split_part(v_link.code_hash, '$', 2);
  v_expected := split_part(v_link.code_hash, '$', 3);

  if v_salt = '' or v_expected = ''
    or encode(
      sha256(convert_to('v1:' || v_salt || ':' || v_code, 'UTF8')),
      'hex'
    ) <> v_expected
  then
    update public.doctor_links
    set failed_attempts = failed_attempts + 1,
        locked_at = case when failed_attempts + 1 >= 5 then now() else locked_at end
    where id = v_link.id
    returning failed_attempts, locked_at into v_failed, v_locked;

    if v_locked is not null then
      return jsonb_build_object('status', 'locked');
    end if;

    return jsonb_build_object('status', 'wrong', 'remaining', greatest(0, 5 - v_failed));
  end if;

  update public.doctor_links
  set used_at = now()
  where id = v_link.id;

  insert into public.responder_access_log (owner_id, detail)
  values (
    v_link.owner_id,
    'Doctor link opened' || case
      when nullif(btrim(coalesce(v_link.label, '')), '') is not null
        then ': ' || btrim(v_link.label)
      else ''
    end
  );

  v_owner := v_link.owner_id;

  select * into v_profile
  from public.profiles
  where person_id = v_owner;

  select i.full_name, i.date_of_birth into v_full_name, v_dob
  from public.identity_links l
  join public.identities i on i.user_id = l.user_id
  where l.person_id = v_owner;

  select * into v_body
  from public.body_metrics
  where person_id = v_owner;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'substance', a.substance,
      'reaction', a.reaction,
      'severity', a.severity
    ) order by a.created_at
  ), '[]'::jsonb) into v_allergies
  from public.allergies a
  where a.owner_id = v_owner;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'generic_name', m.generic_name,
      'dose', m.dose,
      'frequency', m.frequency,
      'as_needed', m.as_needed
    ) order by m.created_at
  ), '[]'::jsonb) into v_medications
  from public.medications m
  where m.owner_id = v_owner;

  select coalesce(jsonb_agg(
    jsonb_build_object('name', c.name) order by c.created_at
  ), '[]'::jsonb) into v_conditions
  from public.conditions c
  where c.owner_id = v_owner;

  select coalesce(jsonb_agg(
    jsonb_build_object('kind', d.kind) order by d.created_at
  ), '[]'::jsonb) into v_devices
  from public.devices d
  where d.owner_id = v_owner;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'first_name', ec.first_name,
      'phone', ec.phone,
      'relationship', ec.relationship,
      'kind', ec.kind,
      'alert_order', ec.alert_order
    ) order by ec.alert_order, ec.created_at
  ), '[]'::jsonb) into v_contacts
  from public.emergency_contacts ec
  where ec.owner_id = v_owner;

  v_record := jsonb_build_object(
    'identity', jsonb_build_object(
      'full_name', v_full_name,
      'date_of_birth', v_dob,
      'sex', v_profile.sex
    ),
    'blood_group', v_profile.blood_group,
    'pregnancy', v_profile.pregnancy,
    'allergies_status', v_profile.allergies_status,
    'medications_status', v_profile.medications_status,
    'conditions_status', v_profile.conditions_status,
    'devices_status', v_profile.devices_status,
    'allergies', v_allergies,
    'medications', v_medications,
    'conditions', v_conditions,
    'devices', v_devices,
    'body', jsonb_build_object(
      'height_cm', v_body.height_cm,
      'weight_kg', v_body.weight_kg,
      'waist_cm', v_body.waist_cm
    ),
    'contacts', v_contacts,
    'country', v_profile.home_country,
    'printed_at', now()
  );

  return jsonb_build_object('status', 'ok', 'record', v_record);
end;
$$;

-- ---------------------------------------------------------------------------
-- Public request form. The owner token can be a doctor link token, an active
-- card token or the owner's person id; a signed-in owner can omit it. Basic
-- length and email checks only; no account is needed for guests.
-- ---------------------------------------------------------------------------
create or replace function public.request_record(
  p_doctor_name text,
  p_clinic text,
  p_email text,
  p_message text,
  p_owner_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_owner uuid;
  v_token text := nullif(lower(btrim(coalesce(p_owner_token, ''))), '');
  v_name text := nullif(left(btrim(coalesce(p_doctor_name, '')), 120), '');
  v_clinic text := nullif(left(btrim(coalesce(p_clinic, '')), 160), '');
  v_email text := nullif(left(btrim(coalesce(p_email, '')), 254), '');
  v_message text := nullif(left(btrim(coalesce(p_message, '')), 2000), '');
begin
  if v_token is not null then
    select dl.owner_id into v_owner
    from public.doctor_links dl
    where dl.token = v_token
    limit 1;

    if v_owner is null then
      select ec.owner_id into v_owner
      from public.emergency_cards ec
      where ec.public_token = v_token
      limit 1;
    end if;

    if v_owner is null then
      select p.person_id into v_owner
      from public.profiles p
      where p.person_id::text = v_token
      limit 1;
    end if;
  else
    v_owner := public.current_person_id();
  end if;

  if v_owner is null then
    return jsonb_build_object('status', 'invalid', 'field', 'owner');
  end if;

  if v_name is null then
    return jsonb_build_object('status', 'invalid', 'field', 'doctor_name');
  end if;

  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return jsonb_build_object('status', 'invalid', 'field', 'email');
  end if;

  insert into public.doctor_requests (owner_id, doctor_name, clinic, email, message)
  values (v_owner, v_name, v_clinic, v_email, v_message);

  return jsonb_build_object('status', 'ok');
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants: owner creation only for signed-in owners; public status, redeem and
-- request for guests and signed-in users.
-- ---------------------------------------------------------------------------
revoke all on function public.create_doctor_link(text) from public, anon, authenticated;
grant execute on function public.create_doctor_link(text) to authenticated;

revoke all on function public.get_doctor_link_status(text) from public, anon, authenticated;
grant execute on function public.get_doctor_link_status(text) to anon, authenticated;

revoke all on function public.redeem_doctor_code(text, text) from public, anon, authenticated;
grant execute on function public.redeem_doctor_code(text, text) to anon, authenticated;

revoke all on function public.request_record(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.request_record(text, text, text, text, text) to anon, authenticated;
