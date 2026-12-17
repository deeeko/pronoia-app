# Database

PostgreSQL on Supabase. Migrations are plain SQL files in `db/migrations/`, applied in order.

## Apply a migration

1. Open the Supabase dashboard for the Pronoia project.
2. Go to **SQL Editor → New query**.
3. Paste the whole contents of the migration file and press **Run**.
4. The migration is written to be re-runnable: tables use `if not exists`, policies and triggers are dropped and recreated, functions use `create or replace`.

(With the Supabase CLI: `supabase db push`, or `psql "$DATABASE_URL" -f db/migrations/0001_phase_b_identity_record.sql`.)

## Migrations

| File | Phase | What it adds |
| --- | --- | --- |
| `0001_phase_b_identity_record.sql` | B | `identities`, `identity_links`, `profiles`, `allergies`, `medications`, `conditions`, `devices`, `consents`, `timeline_events`; the functions `current_person_id()`, `has_consented()` and `handle_new_user()`; triggers for new sign-ins, the timeline and `updated_at`; row-level security on every table |

## What the first migration protects

- **Identity kept apart from health data.** `identities` holds name, email, photo and exact date of birth. Every health table carries only the random `person_id`. `identity_links` is the only place the two meet, and it has no API access: only the security-definer function `current_person_id()` reads it.
- **Row-level security.** Every table has RLS on. The signed-in owner can select, insert and update only their own rows (`person_id = current_person_id()`); `timeline_events` accepts new rows only, so the log cannot be edited. Guests (`anon`) have no access to these tables.
- **New sign-in.** The `on_auth_user_created` trigger copies the Google name, email and photo into `identities`, creates the random `person_id` link and an empty `profiles` row. `handle_new_user()` is security definer and is owned by the database owner.
- **Consent and timeline.** Inserting a consent writes a `timeline_events` row in the same transaction; saving a profile step does the same.
- **Not answered, never blank.** Every essential starts as `not_answered` (or `unknown` for severity); `none`, `listed` and `not_answered` are the only statuses.
