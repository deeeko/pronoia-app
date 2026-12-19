-- 0019 Phase C: rate-limit public doctor requests and team invite responses.
-- Additive and re-runnable. Needs all migrations through 0018.
-- Apply in Supabase -> SQL Editor (see db/README.md).
--
-- Each session can make at most five doctor requests in one hour. The limit is
-- scoped to the same session fingerprint style as the card view throttle. Each
-- team invite can be changed at most ten times in ten minutes, scoped to its own
-- token.

alter table public.doctor_requests
  add column if not exists session_key text;

create index if not exists doctor_requests_session_created_idx
  on public.doctor_requests (session_key, created_at desc);

alter table public.team_invites
  add column if not exists response_count integer not null default 0
    check (response_count >= 0);
alter table public.team_invites
  add column if not exists response_window_started_at timestamptz;

create or replace function public.respond_to_team_invite(p_token text, p_response text)
returns jsonb
language plpgsql
security definer
set search_path = ''
volatile
as $$
declare
  v_invite public.team_invites%rowtype;
  v_count integer;
  v_window timestamptz;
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

  if v_invite.response_window_started_at is null
    or v_invite.response_window_started_at <= now() - interval '10 minutes'
  then
    v_count := 1;
    v_window := now();
  else
    v_count := v_invite.response_count + 1;
    v_window := v_invite.response_window_started_at;
  end if;

  if v_count > 10 then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  update public.team_invites
  set status = p_response,
      responded_at = now(),
      response_count = v_count,
      response_window_started_at = v_window
  where id = v_invite.id
  returning * into v_invite;

  return jsonb_build_object('status', v_invite.status, 'responded_at', v_invite.responded_at);
end;
$$;

revoke all on function public.respond_to_team_invite(text, text) from public, anon, authenticated;
grant execute on function public.respond_to_team_invite(text, text) to anon, authenticated;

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
  v_headers jsonb;
  v_session text;
  v_count integer;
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

  select count(*)::integer into v_count
  from public.doctor_requests dr
  where dr.session_key = v_session
    and dr.created_at > now() - interval '1 hour';

  if v_count >= 5 then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  insert into public.doctor_requests (owner_id, doctor_name, clinic, email, message, session_key)
  values (v_owner, v_name, v_clinic, v_email, v_message, v_session);

  return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.request_record(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.request_record(text, text, text, text, text) to anon, authenticated;
