-- 0020 Phase C: include the owner's profile photo in the responder and doctor
-- record payloads. Additive and re-runnable. Needs all migrations through 0019.
-- Apply in Supabase -> SQL Editor (see db/README.md).
--
-- identities.photo_url is already text in 0001, so no table change is needed.
-- The public card read is unchanged and never returns a photo.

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
  v_photo_url text;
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

    select i.full_name, i.date_of_birth, i.photo_url
    into v_full_name, v_dob, v_photo_url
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
        'photo_url', v_photo_url,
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

revoke all on function public.redeem_responder_code(text, text) from public, anon, authenticated;
grant execute on function public.redeem_responder_code(text, text) to anon, authenticated;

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
  v_photo_url text;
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

  select i.full_name, i.date_of_birth, i.photo_url
  into v_full_name, v_dob, v_photo_url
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
      'photo_url', v_photo_url,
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

revoke all on function public.redeem_doctor_code(text, text) from public, anon, authenticated;
grant execute on function public.redeem_doctor_code(text, text) to anon, authenticated;
