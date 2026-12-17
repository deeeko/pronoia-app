# Database

PostgreSQL on Supabase. Migrations are plain SQL files in `db/migrations/`, applied in order.

## Apply a migration

1. Open the Supabase dashboard for the Pronoia project.
2. Go to **SQL Editor → New query**.
3. Paste the whole contents of the migration file and press **Run**.
4. The migration is written to be re-runnable: tables use `if not exists`, policies and triggers are dropped and recreated, functions use `create or replace`.

Apply the files in order: `0001_phase_b_identity_record.sql`, then `0002_phase_b_body_sharing_card.sql` (0002 needs 0001).

(With the Supabase CLI: `supabase db push`, or with `psql`, `psql "$DATABASE_URL" -f db/migrations/0001_phase_b_identity_record.sql` then `psql "$DATABASE_URL" -f db/migrations/0002_phase_b_body_sharing_card.sql`.)

## Migrations

| File | Phase | What it adds |
| --- | --- | --- |
| `0001_phase_b_identity_record.sql` | B | `identities`, `identity_links`, `profiles`, `allergies`, `medications`, `conditions`, `devices`, `consents`, `timeline_events`; the functions `current_person_id()`, `has_consented()` and `handle_new_user()`; triggers for new sign-ins, the timeline and `updated_at`; row-level security on every table |
| `0002_phase_b_body_sharing_card.sql` | B2 | `body_metrics`, `sharing_choices`, `emergency_cards`; `handle_new_profile()` (creates the body and sharing rows); `log_profile_change()` replaced so the body and essentials steps get their own timeline events; `log_card_made()`; row-level security on the three new tables; backfill for existing profiles. Needs 0001. |

## What the first migration protects

- **Identity kept apart from health data.** `identities` holds name, email, photo and exact date of birth. Every health table carries only the random `person_id`. `identity_links` is the only place the two meet, and it has no API access: only the security-definer function `current_person_id()` reads it.
- **Row-level security.** Every table has RLS on. The signed-in owner can select, insert and update only their own rows (`person_id = current_person_id()`); `timeline_events` accepts new rows only, so the log cannot be edited. Guests (`anon`) have no access to these tables.
- **New sign-in.** The `on_auth_user_created` trigger copies the Google name, email and photo into `identities`, creates the random `person_id` link and an empty `profiles` row. `handle_new_user()` is security definer and is owned by the database owner.
- **Consent and timeline.** Inserting a consent writes a `timeline_events` row in the same transaction; saving a profile step does the same.
- **Not answered, never blank.** Every essential starts as `not_answered` (or `unknown` for severity); `none`, `listed` and `not_answered` are the only statuses.

## What 0002 adds

- **Body (`body_metrics`, one row per person).** Height, weight and waist are always stored in metric (`height_cm`, `weight_kg`, `waist_cm`), with range checks. The unit the owner chose is kept only for display: `height_unit` is `cm` or `ft_in`, `weight_unit` is `kg` or `lb` (no stone). Waist is optional and is shown in the height unit (cm, or inches with `ft_in`). The app converts before saving; the database never stores imperial numbers.
- **Sharing (`sharing_choices`, one row per person).** One tick per essential: `share_blood_group`, `share_allergies`, `share_medications`, `share_conditions`, `share_devices` (implants and devices), `share_pregnancy`. All `false` by default, so nothing is shared until the owner ticks it.
- **Rows made for you.** The `profiles_create_rows` trigger (`handle_new_profile()`) creates the body and sharing rows when a profile is created, and the backfill does the same for profiles made before 0002. The app only ever updates these rows.
- **Emergency card (`emergency_cards`).** `public_token` is 64 random hex characters (two random UUIDs, about 244 random bits) and is unique. A partial unique index allows only one active card per person (`revoked_at is null`); a revoked card keeps its row. The owner can read and make their own card only: insert is granted on `owner_id` alone, so the token, `created_at` and `revoked_at` always come from the database. There is no update, delete or public read yet: revoking a card and the stranger's page come in phase C.
- **Timeline.** `log_profile_change()` now writes one event per step newly added to `profile_steps_completed`: `body` → "Body saved", `essentials` → "Emergency essentials saved", any other step → "Profile step saved". Events come from pressing Next, never from each saved-as-you-go answer. Making a card writes "Emergency card made" (`log_card_made()`). All in the same transaction.
- **Row-level security.** On all three tables, owner only (`person_id = current_person_id()`, or `owner_id` on cards). Guests (`anon`) have no access.
