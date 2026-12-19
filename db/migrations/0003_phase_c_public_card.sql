-- 0003 Phase C: revoking a card, the access log for card openings, and the
-- public read function for the stranger's page. Additive only.
-- Needs 0002. Re-runnable. Apply in Supabase -> SQL Editor (see db/README.md).

-- ---------------------------------------------------------------------------
-- Access log: one row per opening of a public card. Written only by
-- get_public_card(); the owner can read the views of their own cards.
-- ---------------------------------------------------------------------------
create table if not exists public.card_views (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.emergency_cards (id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create index if not exists card_views_card_viewed_idx
  on public.card_views (card_id, viewed_at desc);

-- ---------------------------------------------------------------------------
-- Timeline: revoking a card is written in the same transaction.
-- ---------------------------------------------------------------------------
create or replace function public.log_card_revoked()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.revoked_at is null and new.revoked_at is not null then
    insert into public.timeline_events (owner_id, kind, source_table, source_id, summary)
    values (new.owner_id, 'card', 'emergency_cards', new.id, 'Emergency card revoked');
  end if;
  return new;
end;
$$;

drop trigger if exists emergency_cards_revoked_timeline on public.emergency_cards;
create trigger emergency_cards_revoked_timeline
  after update on public.emergency_cards
  for each row execute function public.log_card_revoked();

-- ---------------------------------------------------------------------------
-- Row-level security: card owner can revoke their own card; card views are
-- readable only by the card's owner.
-- ---------------------------------------------------------------------------
alter table public.card_views enable row level security;

drop policy if exists emergency_cards_update_own on public.emergency_cards;
create policy emergency_cards_update_own on public.emergency_cards
  for update to authenticated using (owner_id = public.current_person_id())
  with check (owner_id = public.current_person_id());

drop policy if exists card_views_select_own on public.card_views;
create policy card_views_select_own on public.card_views
  for select to authenticated
  using (
    exists (
      select 1 from public.emergency_cards c
      where c.id = card_id and c.owner_id = public.current_person_id()
    )
  );

-- ---------------------------------------------------------------------------
-- Grants: the owner may update revoked_at only, so the token, owner and dates
-- cannot be changed from the browser. Guests have no access to card_views;
-- rows are written only by get_public_card().
-- ---------------------------------------------------------------------------
revoke all on public.card_views from anon, authenticated;
grant select on public.card_views to authenticated;
grant update (revoked_at) on public.emergency_cards to authenticated;

-- ---------------------------------------------------------------------------
-- Public read: the stranger's page. Returns only the first name, country,
-- card date and the ticked essentials; never the full name, date of birth,
-- email, photo, person_id, card id, token or anything unticked. Each valid
-- opening writes one card_views row. Volatile because it writes.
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
  v_has_share boolean;
  v_first_name text;
  v_essentials jsonb := '[]'::jsonb;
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

  return jsonb_build_object(
    'first_name', v_first_name,
    'country', v_profile.home_country,
    'card_created_at', v_card.created_at,
    'essentials', v_essentials
  );
end;
$$;

revoke all on function public.get_public_card(text) from public;
grant execute on function public.get_public_card(text) to anon, authenticated;
