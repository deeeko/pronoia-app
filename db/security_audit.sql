-- Read-only security audit for the Pronoia public schema.
-- Run the whole file in Supabase -> SQL Editor. It returns one result table:
--   check_name | status (PASS / FAIL / INFO) | detail
-- No rows are changed.

with
  public_tables as (
    select c.oid, c.relname, c.relrowsecurity, c.relforcerowsecurity
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
  ),
  rls_bad as (
    select relname
    from public_tables
    where not relrowsecurity or not relforcerowsecurity
  ),
  anon_table_privileges as (
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and (
        has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        or has_any_column_privilege('anon', c.oid, 'SELECT')
        or has_any_column_privilege('anon', c.oid, 'INSERT')
        or has_any_column_privilege('anon', c.oid, 'UPDATE')
        or has_any_column_privilege('anon', c.oid, 'REFERENCES')
      )
  ),
  public_functions as (
    select
      p.oid,
      p.proname,
      pg_get_function_identity_arguments(p.oid) as args,
      p.prosecdef,
      p.proconfig,
      pg_get_userbyid(p.proowner) as owner_name
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
  ),
  anon_functions as (
    select proname, args
    from public_functions
    where has_function_privilege('anon', oid, 'EXECUTE')
  ),
  unexpected_anon_functions as (
    select proname || '(' || args || ')' as fn
    from anon_functions
    where proname not in (
      'get_public_card',
      'redeem_responder_code',
      'get_team_invite',
      'respond_to_team_invite',
      'get_team_card',
      'get_doctor_link_status',
      'redeem_doctor_code',
      'request_record'
    )
  ),
  required_anon_functions as (
    select expected.name
    from (values
      ('get_public_card'),
      ('redeem_responder_code'),
      ('get_team_invite'),
      ('respond_to_team_invite'),
      ('get_team_card'),
      ('get_doctor_link_status'),
      ('redeem_doctor_code'),
      ('request_record')
    ) as expected(name)
    where not exists (
      select 1 from anon_functions af where af.proname = expected.name
    )
  ),
  bad_search_path as (
    select proname || '(' || args || ')' as fn
    from public_functions
    where prosecdef
      and not exists (
        select 1
        from unnest(coalesce(proconfig, '{}'::text[])) as cfg
        where cfg like 'search_path=%'
      )
  ),
  bad_function_owners as (
    select proname || '(' || args || ')' as fn
    from public_functions
    where owner_name in ('anon', 'authenticated')
  ),
  policy_counts as (
    select c.relname, count(p.oid)::integer as policy_count
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_policy p on p.polrelid = c.oid
    where n.nspname = 'public'
      and c.relkind = 'r'
    group by c.relname
  )
select check_name, status, detail
from (
  select
    1 as sort_order,
    'rls_enabled_and_forced' as check_name,
    case when not exists (select 1 from rls_bad) then 'PASS' else 'FAIL' end as status,
    case
      when not exists (select 1 from rls_bad)
        then 'All public tables have RLS enabled and forced.'
      else 'Missing on: ' || (select string_agg(relname, ', ' order by relname) from rls_bad)
    end as detail

  union all

  select
    2,
    'anon_no_table_privileges',
    case when not exists (select 1 from anon_table_privileges) then 'PASS' else 'FAIL' end,
    case
      when not exists (select 1 from anon_table_privileges)
        then 'anon has no table privileges.'
      else 'Tables: ' || (select string_agg(relname, ', ' order by relname) from anon_table_privileges)
    end

  union all

  select
    3,
    'only_intended_anon_functions',
    case when not exists (select 1 from unexpected_anon_functions) then 'PASS' else 'FAIL' end,
    case
      when not exists (select 1 from unexpected_anon_functions)
        then 'Anon executable: ' || coalesce(
          (select string_agg(proname || '(' || args || ')', ', ' order by proname, args) from anon_functions),
          'none'
        )
      else 'Unexpected: ' || (
        select string_agg(fn, ', ' order by fn) from unexpected_anon_functions
      )
    end

  union all

  select
    4,
    'required_anon_functions',
    case when not exists (select 1 from required_anon_functions) then 'PASS' else 'FAIL' end,
    case
      when not exists (select 1 from required_anon_functions)
        then 'All current public functions are executable by anon.'
      else 'Missing anon execute: ' || (
        select string_agg(name, ', ' order by name) from required_anon_functions
      )
    end

  union all

  select
    5,
    'security_definer_search_path',
    case when not exists (select 1 from bad_search_path) then 'PASS' else 'FAIL' end,
    case
      when not exists (select 1 from bad_search_path)
        then 'Every security definer function has search_path set.'
      else 'Missing: ' || (select string_agg(fn, ', ' order by fn) from bad_search_path)
    end

  union all

  select
    6,
    'function_owners',
    case when not exists (select 1 from bad_function_owners) then 'PASS' else 'FAIL' end,
    case
      when not exists (select 1 from bad_function_owners)
        then 'No public function is owned by anon or authenticated.'
      else 'Owned by app roles: ' || (
        select string_agg(fn, ', ' order by fn) from bad_function_owners
      )
    end

  union all

  select
    7,
    'card_views_row_count',
    'INFO',
    (select count(*)::text from public.card_views)

  union all

  select
    8,
    'responder_access_log_row_count',
    'INFO',
    (select count(*)::text from public.responder_access_log)

  union all

  select
    20,
    'policy count: ' || relname,
    'INFO',
    policy_count::text || ' policies'
  from policy_counts
) as audit
order by sort_order, check_name;
