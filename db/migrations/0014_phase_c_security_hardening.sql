-- 0014 Phase C hardening: force row-level security on every app table, tighten
-- default privileges, revoke public function execution, lock every security
-- definer function's search path, and throttle repeated public card views.
-- Additive and re-runnable. Needs all migrations through 0013. Apply in
-- Supabase -> SQL Editor (see db/README.md).
--
-- Function grants after this migration:
--   anon, authenticated:
--     get_public_card(text)
--     redeem_responder_code(text, text)
--     get_team_invite(text)
--     respond_to_team_invite(text, text)
--     get_team_card(text)
--     (redeem_doctor_code and request_record are not in this schema yet; grant
--      them to anon and authenticated when their jobs add them)
--   authenticated only:
--     set_updated_at()
--     current_person_id()
--     has_consented()
--     handle_new_user()
--     log_consent()
--     log_profile_change()
--     handle_new_profile()
--     log_card_made()
--     log_card_revoked()
--     create_responder_code()
--     verify_responder_code()
--     log_activity_event()
--     log_meal_event()
--   public: no function execution.

-- ---------------------------------------------------------------------------
-- Every table the app owns: enable and force row-level security, and make sure
-- guests have no table privileges. The owner keeps the existing grants.
-- ---------------------------------------------------------------------------
do $$
declare
  v_table text;
  v_tables text[] := array[
    'identities',
    'identity_links',
    'profiles',
    'allergies',
    'medications',
    'conditions',
    'devices',
    'consents',
    'timeline_events',
    'body_metrics',
    'sharing_choices',
    'emergency_cards',
    'card_views',
    'person_settings',
    'activity_log',
    'meal_log',
    'emergency_contacts',
    'security_events',
    'recovery_codes',
    'custom_foods',
    'responder_codes',
    'responder_access_log',
    'team_invites'
  ];
begin
  foreach v_table in array v_tables loop
    if to_regclass(format('public.%I', v_table)) is not null then
      execute format('alter table public.%I enable row level security', v_table);
      execute format('alter table public.%I force row level security', v_table);
      execute format('revoke all on table public.%I from public, anon', v_table);
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Default privileges for future tables: start with no guest access and the
-- four owner actions for signed-in users. RLS and explicit column grants still
-- control what each table actually allows.
-- ---------------------------------------------------------------------------
alter default privileges in schema public
  revoke all on tables from public, anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- Future functions likewise start closed to guests and public, with execute
-- only for signed-in users until a function is explicitly opened to anon.
alter default privileges in schema public
  revoke execute on functions from public, anon;
alter default privileges in schema public
  grant execute on functions to authenticated;

-- ---------------------------------------------------------------------------
-- Card view throttle: reuse card_views with a session fingerprint. The first
-- 60 openings in 10 minutes for one card and session are logged; later ones
-- still return the card data but do not write more rows.
-- ---------------------------------------------------------------------------
alter table public.card_views
  add column if not exists session_key text;

create index if not exists card_views_throttle_idx
  on public.card_views (card_id, session_key, viewed_at desc);

-- ---------------------------------------------------------------------------
-- Ensure every security definer function in public has an empty search path.
-- ---------------------------------------------------------------------------
do $$
declare
  v_fn regprocedure;
begin
  for v_fn in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and p.prokind = 'f'
  loop
    execute format('alter function %s set search_path = %L', v_fn, '');
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function execution: close everything to public and guests, then open only
-- the intended public functions to anon. All existing functions remain
-- executable by authenticated users.
-- ---------------------------------------------------------------------------
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to authenticated;

grant execute on function public.get_public_card(text) to anon, authenticated;
grant execute on function public.redeem_responder_code(text, text) to anon, authenticated;
grant execute on function public.get_team_invite(text) to anon, authenticated;
grant execute on function public.respond_to_team_invite(text, text) to anon, authenticated;
grant execute on function public.get_team_card(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public card read with the view-log throttle. The payload is the same as
-- 0013: protected by default, open only when the owner chose Open. A single
-- card and session may add at most 60 view rows in 10 minutes; later reads
-- still return the card payload.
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
  v_headers jsonb;
  v_session text;
  v_view_count integer;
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

  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_headers := null;
  end;

  v_session := coalesce(
    nullif(concat_ws('|',
      nullif(v_headers ->> 'x-forwarded-for', ''),
      nullif(v_headers ->> 'cf-connecting-ip', ''),
      nullif(v_headers ->> 'x-real-ip', ''),
      nullif(v_headers ->> 'user-agent', ''),
      auth.uid()::text
    ), ''),
    pg_backend_pid()::text
  );

  select count(*)::integer into v_view_count
  from public.card_views cv
  where cv.card_id = v_card.id
    and cv.session_key = v_session
    and cv.viewed_at > now() - interval '10 minutes';

  if v_view_count < 60 then
    insert into public.card_views (card_id, session_key)
    values (v_card.id, v_session);
  end if;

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

-- Keep the intended public function grants explicit after replacing the read.
grant execute on function public.get_public_card(text) to anon, authenticated;
grant execute on function public.redeem_responder_code(text, text) to anon, authenticated;
grant execute on function public.get_team_invite(text) to anon, authenticated;
grant execute on function public.respond_to_team_invite(text, text) to anon, authenticated;
grant execute on function public.get_team_card(text) to anon, authenticated;
