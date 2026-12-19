-- 0010 Phase C: responder codes and responder record openings.
-- Additive only. Row-level security: the owner can read their own openings.
-- Needs 0001, 0002, 0005, 0006 and 0009. Re-runnable. Apply in Supabase ->
-- SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Responder codes: one active six-digit code per owner at a time. Only a
-- salted hash is stored. A code expires in 30 minutes and is used once.
-- ---------------------------------------------------------------------------
create table if not exists public.responder_codes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  failed_attempts integer not null default 0,
  locked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists responder_codes_owner_created_idx
  on public.responder_codes (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Access log: one row per successful responder open. Written only by
-- redeem_responder_code(); the owner can read their own rows.
-- ---------------------------------------------------------------------------
create table if not exists public.responder_access_log (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (person_id) on delete cascade,
  code_id uuid references public.responder_codes (id) on delete set null,
  detail text,
  opened_at timestamptz not null default now()
);
create index if not exists responder_access_log_owner_opened_idx
  on public.responder_access_log (owner_id, opened_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security: own rows only.
-- ---------------------------------------------------------------------------
alter table public.responder_codes enable row level security;
alter table public.responder_access_log enable row level security;

drop policy if exists responder_codes_select_own on public.responder_codes;
create policy responder_codes_select_own on public.responder_codes
  for select to authenticated using (owner_id = public.current_person_id());

drop policy if exists responder_access_log_select_own on public.responder_access_log;
create policy responder_access_log_select_own on public.responder_access_log
  for select to authenticated using (owner_id = public.current_person_id());

-- ---------------------------------------------------------------------------
-- Grants: no direct table access for guests. The owner can read the access
-- log; codes and log rows are written by the security-definer functions.
-- ---------------------------------------------------------------------------
revoke all on public.responder_codes, public.responder_access_log from anon;
revoke all on public.responder_codes, public.responder_access_log from authenticated;
grant select on public.responder_access_log to authenticated;

-- ---------------------------------------------------------------------------
-- Create a fresh code for the signed-in owner. Old unused codes are replaced.
-- Returns the six digits once; only the salted hash is kept.
-- ---------------------------------------------------------------------------
create or replace function public.create_responder_code()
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
  v_expected text;
  v_expires timestamptz := now() + interval '30 minutes';
  v_id uuid;
  v_other public.responder_codes%rowtype;
  v_collision boolean;
  v_tries integer := 0;
begin
  v_owner := public.current_person_id();
  if v_owner is null then
    return null;
  end if;

  delete from public.responder_codes
  where owner_id = v_owner and used_at is null;

  loop
    v_tries := v_tries + 1;
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := lpad((
      (
        (get_byte(v_bytes, 0)::bigint * 16777216)
        + (get_byte(v_bytes, 1)::bigint * 65536)
        + (get_byte(v_bytes, 2)::bigint * 256)
        + get_byte(v_bytes, 3)::bigint
      ) % 1000000
    )::text, 6, '0');

    v_collision := false;
    for v_other in
      select *
      from public.responder_codes
      where used_at is null and expires_at > now()
    loop
      v_salt := split_part(v_other.code_hash, '$', 2);
      v_expected := split_part(v_other.code_hash, '$', 3);
      if v_salt <> '' and v_expected <> ''
        and encode(
          sha256(convert_to('v1:' || v_salt || ':' || v_code, 'UTF8')),
          'hex'
        ) = v_expected
      then
        v_collision := true;
        exit;
      end if;
    end loop;

    exit when not v_collision;
    if v_tries >= 100 then
      raise exception 'Could not make a unique responder code';
    end if;
  end loop;

  v_salt := substr(
    encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'),
    1,
    32
  );
  v_hash := encode(
    sha256(convert_to('v1:' || v_salt || ':' || v_code, 'UTF8')),
    'hex'
  );

  insert into public.responder_codes (owner_id, code_hash, expires_at)
  values (v_owner, 'v1$' || v_salt || '$' || v_hash, v_expires)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'code', v_code, 'expires_at', v_expires);
end;
$$;

-- ---------------------------------------------------------------------------
-- Verify the owner's current code status without revealing the digits.
-- ---------------------------------------------------------------------------
create or replace function public.verify_responder_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_owner uuid;
  v_row public.responder_codes%rowtype;
begin
  v_owner := public.current_person_id();
  if v_owner is null then
    return null;
  end if;

  select * into v_row
  from public.responder_codes
  where owner_id = v_owner and used_at is null
  order by created_at desc
  limit 1;

  if not found then
    return jsonb_build_object('status', 'none', 'active', false);
  end if;

  if v_row.locked_at is not null then
    return jsonb_build_object(
      'status', 'locked',
      'active', false,
      'expires_at', v_row.expires_at,
      'failed_attempts', v_row.failed_attempts
    );
  end if;

  if v_row.expires_at <= now() then
    return jsonb_build_object(
      'status', 'expired',
      'active', false,
      'expires_at', v_row.expires_at,
      'failed_attempts', v_row.failed_attempts
    );
  end if;

  return jsonb_build_object(
    'status', 'active',
    'active', true,
    'expires_at', v_row.expires_at,
    'failed_attempts', v_row.failed_attempts
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Redeem a responder code for one owner, found from the active card token.
-- A valid code is marked used, the opening is logged and the full record is
-- returned. Wrong codes never return record data and only affect this owner's
-- latest unused code.
-- ---------------------------------------------------------------------------
drop function if exists public.redeem_responder_code(text);

create or replace function public.redeem_responder_code(p_token text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_code text;
  v_row public.responder_codes%rowtype;
  v_unused public.responder_codes%rowtype;
  v_found boolean := false;
  v_salt text;
  v_expected text;
  v_owner uuid;
  v_card_owner uuid;
  v_failed integer;
  v_locked timestamptz;
  v_profile public.profiles%rowtype;
  v_full_name text;
  v_dob date;
  v_body public.body_metrics%rowtype;
  v_allergies jsonb;
  v_medications jsonb;
  v_conditions jsonb;
  v_devices jsonb;
  v_contacts jsonb;
  v_events jsonb;
  v_last_meal jsonb;
  v_card jsonb;
  v_record jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'wrong');
  end if;

  select c.owner_id into v_card_owner
  from public.emergency_cards c
  where c.public_token = p_token and c.revoked_at is null;

  if not found then
    return jsonb_build_object('status', 'wrong');
  end if;

  v_owner := v_card_owner;
  v_code := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');

  -- Check only this owner's codes; a used or expired one still returns expired.
  for v_row in
    select *
    from public.responder_codes
    where owner_id = v_owner
    order by created_at desc
  loop
    v_salt := split_part(v_row.code_hash, '$', 2);
    v_expected := split_part(v_row.code_hash, '$', 3);
    if v_salt <> '' and v_expected <> '' then
      if encode(
        sha256(convert_to('v1:' || v_salt || ':' || v_code, 'UTF8')),
        'hex'
      ) = v_expected then
        v_found := true;
        exit;
      end if;
    end if;
  end loop;

  if v_found then
    if v_row.locked_at is not null then
      return jsonb_build_object('status', 'locked');
    end if;
    if v_row.used_at is not null or v_row.expires_at <= now() then
      return jsonb_build_object('status', 'expired');
    end if;

    v_owner := v_row.owner_id;
    update public.responder_codes
    set used_at = now()
    where id = v_row.id;

    insert into public.responder_access_log (owner_id, code_id, detail)
    values (v_owner, v_row.id, 'A responder opened your record');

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
        'as_needed', m.as_needed,
        'rescue', m.rescue,
        'started', m.started,
        'stopped', m.stopped
      ) order by m.created_at
    ), '[]'::jsonb) into v_medications
    from public.medications m
    where m.owner_id = v_owner;

    select coalesce(jsonb_agg(
      jsonb_build_object(
        'name', c.name,
        'kind', c.kind,
        'since', c.since,
        'resolved', c.resolved
      ) order by c.created_at
    ), '[]'::jsonb) into v_conditions
    from public.conditions c
    where c.owner_id = v_owner;

    select coalesce(jsonb_agg(
      jsonb_build_object('kind', d.kind, 'since', d.since) order by d.created_at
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

    select coalesce(jsonb_agg(
      jsonb_build_object(
        'at', t.at,
        'kind', t.kind,
        'summary', t.summary,
        'detail', t.detail
      ) order by t.at desc
    ), '[]'::jsonb) into v_events
    from (
      select at, kind, summary, detail
      from public.timeline_events
      where owner_id = v_owner
      order by at desc
      limit 8
    ) t;

    v_last_meal := null;
    select jsonb_build_object('description', ml.description, 'at', ml.created_at)
    into v_last_meal
    from public.meal_log ml
    where ml.owner_id = v_owner
    order by ml.created_at desc
    limit 1;

    v_card := coalesce(
      (
        select jsonb_build_object(
          'active', ec.revoked_at is null,
          'created_at', ec.created_at,
          'revoked_at', ec.revoked_at
        )
        from public.emergency_cards ec
        where ec.owner_id = v_owner
        order by ec.created_at desc
        limit 1
      ),
      jsonb_build_object('active', false, 'created_at', null, 'revoked_at', null)
    );

    v_record := jsonb_build_object(
      'identity', jsonb_build_object(
        'full_name', v_full_name,
        'date_of_birth', v_dob,
        'sex', v_profile.sex,
        'country', v_profile.home_country,
        'birth_month', v_profile.birth_month,
        'birth_year', v_profile.birth_year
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
        'waist_cm', v_body.waist_cm,
        'height_unit', v_body.height_unit,
        'weight_unit', v_body.weight_unit
      ),
      'sample', jsonb_build_object(
        'signs_and_symptoms', null,
        'allergies', v_allergies,
        'medications', v_medications,
        'past_history', v_conditions,
        'last_meal', v_last_meal,
        'events', v_events
      ),
      'contacts', v_contacts,
      'card', v_card
    );

    return jsonb_build_object('status', 'ok', 'record', v_record);
  end if;

  -- Wrong code: count the failed try on this owner's latest unused code only.
  select * into v_unused
  from public.responder_codes
  where owner_id = v_owner and used_at is null
  order by created_at desc
  limit 1;

  if not found then
    return jsonb_build_object('status', 'wrong');
  end if;

  if v_unused.locked_at is not null then
    return jsonb_build_object('status', 'locked');
  end if;

  update public.responder_codes
  set failed_attempts = failed_attempts + 1,
      locked_at = case when failed_attempts + 1 >= 5 then now() else locked_at end
  where id = v_unused.id
  returning failed_attempts, locked_at into v_failed, v_locked;

  if v_locked is not null then
    return jsonb_build_object('status', 'locked');
  end if;

  return jsonb_build_object('status', 'wrong');
end;
$$;

-- ---------------------------------------------------------------------------
-- Function grants: create and verify for signed-in owners; redeem for guests
-- and signed-in users; nothing else for guests.
-- ---------------------------------------------------------------------------
revoke all on function public.create_responder_code() from public;
revoke all on function public.verify_responder_code() from public;
revoke all on function public.redeem_responder_code(text, text) from public;

grant execute on function public.create_responder_code() to authenticated;
grant execute on function public.verify_responder_code() to authenticated;
grant execute on function public.redeem_responder_code(text, text) to anon, authenticated;
