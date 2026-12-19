# Database

PostgreSQL on Supabase. Migrations are plain SQL files in `db/migrations/`, applied in order.

## Apply a migration

1. Open the Supabase dashboard for the Pronoia project.
2. Go to **SQL Editor → New query**.
3. Paste the whole contents of the migration file and press **Run**.
4. The migration is written to be re-runnable: tables use `if not exists`, policies and triggers are dropped and recreated, functions use `create or replace`.

Apply the files in order: `0001_phase_b_identity_record.sql`, then `0002_phase_b_body_sharing_card.sql` (0002 needs 0001), then `0003_phase_c_public_card.sql` (0003 needs 0002), then `0004_phase_c_settings.sql` (0004 needs 0002), then `0005_phase_d_daily.sql` (0005 needs 0001), then `0006_phase_c_privacy_contacts.sql` (0006 needs 0003 and 0004), then `0007_phase_c_security.sql` (0007 needs 0004), then `0008_phase_d_custom_foods.sql` (0008 needs 0001), then `0009_phase_d_drill_timeline_detail.sql` (0009 needs 0001), then `0010_phase_c_responder_codes.sql` (0010 needs 0001, 0002, 0005, 0006 and 0009), then `0011_phase_c_contacts_ready.sql` (0011 needs 0001 and 0004), then `0012_phase_d_daily_timeline.sql` (0012 needs 0001 and 0005), then `0013_phase_c_card_access_control.sql` (0013 needs 0003, 0006 and 0010), then `0014_phase_c_security_hardening.sql` (0014 needs all migrations through 0013), then `0015_phase_c_doctor_view.sql` (0015 needs all migrations through 0014), then `0016_phase_d_daily_repair.sql` (0016 needs all migrations through 0015), then `0017_phase_c_timeline_complete.sql` (0017 needs all migrations through 0016), then `0018_phase_c_seen_notifications.sql` (0018 needs all migrations through 0017), then `0019_phase_c_rate_limits.sql` (0019 needs all migrations through 0018), then `0020_phase_c_profile_photo.sql` (0020 needs all migrations through 0019), then `0021_phase_c_lab_results.sql` (0021 needs all migrations through 0020).

(With the Supabase CLI: `supabase db push`, or with `psql`, `psql "$DATABASE_URL" -f db/migrations/0001_phase_b_identity_record.sql`, then `psql "$DATABASE_URL" -f db/migrations/0002_phase_b_body_sharing_card.sql`, then `psql "$DATABASE_URL" -f db/migrations/0003_phase_c_public_card.sql`, then `psql "$DATABASE_URL" -f db/migrations/0004_phase_c_settings.sql`, then `psql "$DATABASE_URL" -f db/migrations/0005_phase_d_daily.sql`, then `psql "$DATABASE_URL" -f db/migrations/0006_phase_c_privacy_contacts.sql`, then `psql "$DATABASE_URL" -f db/migrations/0007_phase_c_security.sql`, then `psql "$DATABASE_URL" -f db/migrations/0008_phase_d_custom_foods.sql`, then `psql "$DATABASE_URL" -f db/migrations/0009_phase_d_drill_timeline_detail.sql`, then `psql "$DATABASE_URL" -f db/migrations/0010_phase_c_responder_codes.sql`, then `psql "$DATABASE_URL" -f db/migrations/0011_phase_c_contacts_ready.sql`, then `psql "$DATABASE_URL" -f db/migrations/0012_phase_d_daily_timeline.sql`, then `psql "$DATABASE_URL" -f db/migrations/0013_phase_c_card_access_control.sql`, then `psql "$DATABASE_URL" -f db/migrations/0014_phase_c_security_hardening.sql`, then `psql "$DATABASE_URL" -f db/migrations/0015_phase_c_doctor_view.sql`, then `psql "$DATABASE_URL" -f db/migrations/0016_phase_d_daily_repair.sql`, then `psql "$DATABASE_URL" -f db/migrations/0017_phase_c_timeline_complete.sql`, then `psql "$DATABASE_URL" -f db/migrations/0018_phase_c_seen_notifications.sql`, then `psql "$DATABASE_URL" -f db/migrations/0019_phase_c_rate_limits.sql`, then `psql "$DATABASE_URL" -f db/migrations/0020_phase_c_profile_photo.sql`, then `psql "$DATABASE_URL" -f db/migrations/0021_phase_c_lab_results.sql`.)

## Migrations

| File | Phase | What it adds |
| --- | --- | --- |
| `0001_phase_b_identity_record.sql` | B | `identities`, `identity_links`, `profiles`, `allergies`, `medications`, `conditions`, `devices`, `consents`, `timeline_events`; the functions `current_person_id()`, `has_consented()` and `handle_new_user()`; triggers for new sign-ins, the timeline and `updated_at`; row-level security on every table |
| `0002_phase_b_body_sharing_card.sql` | B2 | `body_metrics`, `sharing_choices`, `emergency_cards`; `handle_new_profile()` (creates the body and sharing rows); `log_profile_change()` replaced so the body and essentials steps get their own timeline events; `log_card_made()`; row-level security on the three new tables; backfill for existing profiles. Needs 0001. |
| `0003_phase_c_public_card.sql` | C | `card_views`; `emergency_cards_update_own` policy and column-level update grant on `revoked_at`; `log_card_revoked()` trigger; `get_public_card(token)` security-definer read that logs the view and returns only the ticked essentials; row-level security on `card_views`. Needs 0002. |
| `0004_phase_c_settings.sql` | C2 | `person_settings` with voice, language and units, goal and reminder choices; `handle_new_profile()` replaced to create the settings row; `updated_at` trigger; own-row row-level security; backfill for existing profiles. Needs 0002. |
| `0005_phase_d_daily.sql` | D | `activity_log`, `meal_log`; non-negative number checks; `updated_at` triggers; indexes on `(owner_id, created_at desc)`; own-rows-only row-level security and grants for signed-in owners only. Needs 0001. |
| `0006_phase_c_privacy_contacts.sql` | C3 | `emergency_contacts`; `person_settings.show_contact_on_card`, `card_contact_id` and `alone_check_in`; `get_public_card(token)` replaced to add the optional `contact`; row-level security on contacts. Needs 0003 and 0004. |
| `0007_phase_c_security.sql` | C4 | `security_events` (insert and read only), `recovery_codes` (salted hashes, update used_at only), `person_settings.idle_lock` and `idle_lock_minutes`; own-row row-level security and signed-in-only grants. Needs 0004. |
| `0008_phase_d_custom_foods.sql` | D | `custom_foods`; the owner's own foods with name, optional portion label and grams, required calories and optional macros; non-negative checks; `updated_at` trigger; index on `(owner_id, created_at desc)`; own-rows-only row-level security and grants for signed-in owners only. Needs 0001. |
| `0009_phase_d_drill_timeline_detail.sql` | D | `timeline_events.detail`, an optional detail line used by practice drills; existing own-rows-only policies and grants still apply. Needs 0001. |
| `0010_phase_c_responder_codes.sql` | C | `responder_codes` (salted hashes, unique active six-digit codes, 30-minute expiry, single use, lock after five wrong tries), `responder_access_log`, `create_responder_code()`, `verify_responder_code()` and `redeem_responder_code(p_token, p_code)` scoped to the active card owner and returning the full responder record; own-rows-only RLS and narrow function grants. Needs 0001, 0002, 0005, 0006 and 0009. |
| `0011_phase_c_contacts_ready.sql` | C | Re-runnable repair for `emergency_contacts`: ensures the table, every column the app uses, the settings columns, `updated_at` trigger, own-rows-only RLS and signed-in-only grants are present. Needs 0001 and 0004. |
| `0012_phase_d_daily_timeline.sql` | D | `log_activity_event()` and `log_meal_event()` triggers after insert on `activity_log` and `meal_log`; writes activity and meal rows to `timeline_events` with plain summaries. No delete trigger: timeline rows stay after a log is deleted. Needs 0001 and 0005. |
| `0013_phase_c_card_access_control.sql` | C | `person_settings.card_visibility` (`protected` default or `open`); `card_views.detail`; `team_invites` with own-rows-only RLS and `get_team_invite()` / `respond_to_team_invite()`; `get_public_card()` returns the protected payload by default and the open payload only when chosen; `get_team_card()` returns the open card for confirmed team links and logs "Response team". Needs 0003, 0006 and 0010. |
| `0014_phase_c_security_hardening.sql` | C | Forces RLS on every app table; sets table and function default privileges; revokes public/anon function execution and opens only the intended public functions; forces `search_path = ''` on security definer functions; adds `card_views.session_key` and throttles public card log rows after 60 openings in 10 minutes per card and session. Needs all migrations through 0013. |
| `0015_phase_c_doctor_view.sql` | C | `doctor_links` and `doctor_requests` with forced RLS; `create_doctor_link(label)`, `get_doctor_link_status(token)`, `redeem_doctor_code(token, code)` and `request_record(...)`; doctor links last 15 minutes, lock after five wrong tries, are single-use and log to `responder_access_log`; public requests need an owner link/card token or person id. Needs all migrations through 0014. |
| `0016_phase_d_daily_repair.sql` | D | Adds `timeline_insert_trigger` so forced-RLS timeline triggers can insert; makes `log_activity_event()` and `log_meal_event()` null-safe; re-grants activity, meal and timeline table/function access to authenticated users. Needs all migrations through 0015. |
| `0017_phase_c_timeline_complete.sql` | C/D | Adds `card_views` and `responder_access_log` card-scan triggers, consent-withdrawn trigger, clearer profile/card wording, and `log_emergency_check(text)` for signed-in owners. Keeps the timeline trigger policy safe for the trigger owner. Needs all migrations through 0016. |
| `0018_phase_c_seen_notifications.sql` | C/D | Adds `seen_at` to `card_views`, `responder_access_log` and `timeline_events`; own actions are seen on insert while card scans and emergency checks start unseen; adds owner-only `mark_card_opens_seen()` and `mark_timeline_seen(up_to)`. Needs all migrations through 0017. |
| `0019_phase_c_rate_limits.sql` | C | Adds `doctor_requests.session_key` and replaces `request_record(...)` so each session can make at most five doctor requests in one hour; adds a per-invite response throttle of ten changes in ten minutes to `respond_to_team_invite(...)`. Needs all migrations through 0018. |
| `0020_phase_c_profile_photo.sql` | C | Replaces `redeem_responder_code(...)` and `redeem_doctor_code(...)` so their identity payloads include `photo_url` from `identities.photo_url`; the public card read is unchanged and never returns a photo. Needs all migrations through 0019. |
| `0021_phase_c_lab_results.sql` | C | Adds `lab_results` with forced RLS, own-row policies, owner/taken index, canonical marker/unit check, updated-at trigger, and a timeline writer for saved lab results. Needs all migrations through 0020. |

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

## What 0003 adds

- **Revoking a card.** The owner can update their own `emergency_cards` row (`emergency_cards_update_own`), but only the `revoked_at` column is granted, so the token and the dates cannot be changed from the browser. Replacing a card is revoking the active row and inserting a new one; the partial unique index from 0002 allows one active card. Revoking writes "Emergency card revoked" to the timeline (`log_card_revoked()`, once, when `revoked_at` goes from null to a timestamp).
- **Access log (`card_views`).** One row per opening: `card_id`, `viewed_at`. Indexed on `(card_id, viewed_at desc)`. The owner can read the views of their own cards and nothing else; guests and signed-in users have no insert, update or delete grant, because rows are written only by `get_public_card()`.
- **The stranger's page (`get_public_card(p_token)`).** Security definer, callable by guests and signed-in users. A token that is not 64 lowercase hex, or that matches no active card, returns null. Otherwise it logs one `card_views` row and returns only `first_name` (the first word of the name), `country`, `card_created_at` and the ticked `essentials` in the card front's order: blood group, allergies, medications, conditions, devices, pregnancy. Unticked items are never included; full name, date of birth, email, photo, `person_id`, card id and token are never returned.
- **Row-level security.** Stays on everywhere, including the new `card_views` table.

## What 0004 adds

- **Settings (`person_settings`, one row per person).** Spoken replies start at `emergencies` (everywhere, emergencies or off). Voice speed starts at 1.0 and is checked between 0.5 and 2.0. Listening starts off until the microphone is allowed. Current country is null for automatic. Lab, body, distance and temperature units start at `home` and can be set by hand. Goal starts at `maintain`; one action today and the three email reminder choices start on. `updated_at` is set by the shared `set_updated_at()` trigger.
- **Rows made for you.** `handle_new_profile()` now creates the body, sharing and settings rows when a profile is created, and the backfill does the same for profiles made before 0004. The app only ever updates the row.
- **Row-level security and grants.** The signed-in owner can select, insert and update only their own row (`person_id = current_person_id()`). Guests (`anon`) have no access. There is no delete grant: the row goes with the profile.

## What 0005 adds

- **Activity log (`activity_log`).** One row per activity entry: `activity` (for example `run`, `walk`, `cycle`), optional `distance_km`, `duration_s`, `pace_s_per_km` and `kcal`, plus `source_text` for the sentence the owner wrote. Every number is optional and checked non-negative; a value that could not be read or worked out is left null, never a made-up zero. Indexed on `(owner_id, created_at desc)`.
- **Meal log (`meal_log`).** One row per food entry: `description`, optional `kcal`, `protein_g`, `carbs_g` and `fat_g`, plus `source_text`. Every number is optional and checked non-negative. Indexed on `(owner_id, created_at desc)`.
- **Timeline.** No trigger: not every log is written to the timeline.
- **Row-level security and grants.** On both tables the signed-in owner can select, insert, update and delete only their own rows (`owner_id = current_person_id()`). Guests (`anon`) have no access. `updated_at` is set by the shared `set_updated_at()` trigger.

## What 0006 adds

- **Emergency contacts (`emergency_contacts`).** One row per contact or service: `first_name`, `phone`, optional `relationship`, `kind` (`contact`, `doctor`, `hospital`, `insurer`) and `alert_order` for the contact order. Indexed on `(owner_id, alert_order)`. Own-rows-only row-level security and grants for signed-in owners only; `updated_at` is set by the shared trigger.
- **Settings additions.** `person_settings.show_contact_on_card` and `alone_check_in` start off. `card_contact_id` points at one of the owner's contacts and is set to null if that contact is removed.
- **The public card read.** `get_public_card(p_token)` is unchanged except that, when `show_contact_on_card` is true and `card_contact_id` is set to one of the owner's contacts, the jsonb adds `contact: { first_name, phone }`. Nothing else is returned.
- **No `shared_links` table yet.** The live card link is the active `emergency_cards` row, and its openings are in `card_views`. Shared record links and doctor request codes come with a later job, so no empty table was added.

## What 0007 adds

- **Security activity (`security_events`).** One row per sign-in, sign-out, two-step change, recovery-code use, device removal or other security change. Indexed on `(owner_id, created_at desc)`. The owner can read and insert their own rows; there is no update or delete grant, so the log is view only.
- **Recovery codes (`recovery_codes`).** One row per single-use code, storing only a salted SHA-256 hash in `code_hash` and `used_at` once spent. The owner can read, insert and update their own rows; there is no delete grant, so replacing codes marks the old rows used.
- **Settings additions.** `person_settings.idle_lock` starts off and `idle_lock_minutes` starts at 5, checked between 1 and 120.
- **Row-level security and grants.** Own rows only on both tables. Guests (`anon`) have no access.

## What 0008 adds

- **Custom foods (`custom_foods`).** One row per food the owner adds: `name`, optional `portion_label` and `portion_grams`, required `kcal`, optional `protein_g`, `carbs_g` and `fat_g`. Every number is checked non-negative; missing macros stay null, never a made-up zero. Indexed on `(owner_id, created_at desc)`.
- **Meal log stays separate.** Deleting a custom food removes only the food row; already logged `meal_log` rows keep their own description and values.
- **Timeline.** No trigger: not every food change is written to the timeline.
- **Row-level security and grants.** The signed-in owner can select, insert, update and delete only their own rows (`owner_id = current_person_id()`). Guests (`anon`) have no access. `updated_at` is set by the shared `set_updated_at()` trigger.

## What 0009 adds

- **Timeline detail.** `timeline_events.detail` is an optional text line for events that need more than their summary, such as the time taken on a practice drill (`kind = 'drill'`, `summary = 'Practice drill'`). Existing rows keep null.
- **No policy or grant change.** The own-rows-only select and insert policies and the signed-in-only table grants from 0001 still apply.

## What 0010 adds

- **Responder codes (`responder_codes`).** One active six-digit code per owner, stored only as a salted `v1$salt$hash` SHA-256 hash. Active codes are unique; generation retries on a collision. Codes expire after 30 minutes, are used once, count failed tries and lock after five. `create_responder_code()` replaces old unused codes and returns the six digits once; `verify_responder_code()` gives the owner the current status without revealing the digits.
- **Responder access log (`responder_access_log`).** One row per successful open with the owner, code and time. The owner can read their own rows; guests cannot read the table.
- **Redeem function (`redeem_responder_code(p_token, p_code)`).** Callable by guests and signed-in users. The active card token finds the owner; only that owner's latest unused code is checked, and a wrong try increments and locks only that owner's code. A valid, unexpired, unlocked code is marked used, writes one access log row and returns the full record: identity, blood group, allergies with reaction and severity, medicines with dose and frequency, conditions, devices, pregnancy, body measures, SAMPLE history fields, emergency contacts and card state. Wrong codes return only a status, never record data; used or expired codes return expired; locked codes return locked.
- **Grants and RLS.** RLS is on for both tables. `create_responder_code()` and `verify_responder_code()` are granted to authenticated users; `redeem_responder_code(text, text)` is granted to anon and authenticated; nothing else is granted to anon.

## What 0011 adds

- **Response team repair.** Re-runnable safety net for `emergency_contacts`: creates the table if it is missing, adds any missing columns the app reads or writes, ensures the `person_settings` contact columns, and recreates the `updated_at` trigger.
- **RLS and grants.** Recreates the four own-rows-only policies (`owner_id = current_person_id()`) and grants `select, insert, update, delete` to authenticated users only. Guests (`anon`) have no access.

## What 0012 adds

- **Activity timeline trigger.** `log_activity_event()` runs after insert on `activity_log` and adds a `timeline_events` row with `kind = 'activity'`, `source_table = 'activity_log'`, `source_id = new.id`, and a plain summary such as `Run, 5.0 km · 28:00`. Missing distance or duration is left out.
- **Meal timeline trigger.** `log_meal_event()` runs after insert on `meal_log` and adds a `timeline_events` row with `kind = 'meal'`, `source_table = 'meal_log'`, `source_id = new.id`, and `summary = new.description` (for example `2 eggs`).
- **No delete trigger.** `timeline_events` is append-only and has no delete policy. Deleting an activity or meal log leaves its timeline row as the record that it was logged.
- **Grants and policies unchanged.** Both triggers are security definer with an empty search path; existing row-level security and grants stay as they are.

## What 0013 adds

- **Card visibility (`person_settings.card_visibility`).** `protected` is the default. `open` restores the stranger card payload from 0006. Changing it in Settings > Privacy writes a `security_change` event with detail `Card visibility changed`.
- **Protected public card (`get_public_card`).** Every active card opening still writes one `card_views` row. In protected mode the payload has only `first_name: null`, `country`, `card_created_at`, `essentials: []`, `protected: true` and `has_essentials` (true when at least one sharing tick is on). The contact is omitted.
- **Response team invites (`team_invites`).** One row per invite with `owner_id`, `contact_id`, a 64-hex `token`, `status` (`invited`, `confirmed`, `removed`), `responded_at` and timestamps. RLS lets the owner read and make invites for their own contacts only. `get_team_invite(token)` returns the invite status and first names; `respond_to_team_invite(token, response)` confirms or removes the invite. A removed invite stays removed.
- **Team card (`get_team_card`).** Only a confirmed invite token returns the open card payload for that owner and logs a `card_views` row with detail `Response team`. Otherwise it returns null. Callable by guests and signed-in users.
- **Card opening detail.** `card_views.detail` is optional and keeps labels such as `Response team`; existing rows keep null.
- **Responder code unchanged.** `redeem_responder_code(token, code)` still returns the full record and remains the hospital/responder unlock.

## What 0014 adds

- **Forced RLS.** Every table in `public` has `enable row level security` and `force row level security` applied. This also applies to `identity_links`, which has no API policies and no grants.
- **Default privileges.** Future tables in `public` start with no privileges for `public` or `anon`; signed-in users start with select, insert, update and delete, still controlled by RLS and explicit column grants. Future functions start closed to `public` and `anon`, with execute for authenticated users until a function is explicitly opened.
- **Function execution.** Public and anon execute is revoked from every function in `public`. Only `get_public_card(text)`, `redeem_responder_code(text, text)`, `get_team_invite(text)`, `respond_to_team_invite(text, text)` and `get_team_card(text)` are granted to anon and authenticated. All other functions are granted to authenticated only. `redeem_doctor_code` and `request_record` are not in this schema yet; they are listed as intended anon functions for their future jobs.
- **Search path.** Every security definer function in `public` is altered to set `search_path = ''`.
- **View log throttle.** `card_views.session_key` stores a request fingerprint. `get_public_card` still returns the card when a card and session exceed 60 openings in 10 minutes, but stops adding more `card_views` rows for that card and session. `get_public_card` keeps the 0013 protected/open payloads.
- **Security audit.** `db/security_audit.sql` is a read-only SQL Editor script that returns PASS/FAIL checks and INFO rows for `card_views`/`responder_access_log` counts and policy counts per table.

## What 0015 adds

- **Doctor links (`doctor_links`).** One live link per owner with a 64-hex token, optional label, salted six-digit code hash, 15-minute expiry, single use, five wrong tries before lock and owner cancellation with `revoked_at`. RLS is enabled and forced; the owner reads links without the code hash and may update `revoked_at` only.
- **Doctor requests (`doctor_requests`).** Public request rows with doctor name, clinic, email and message. The owner reads their own requests; the public form has no table access and writes through `request_record(...)`.
- **Doctor functions.** `create_doctor_link(label)` creates a link for the signed-in owner and replaces unused links; `get_doctor_link_status(token)` returns only the link state; `redeem_doctor_code(token, code)` returns the summary record or a status and logs successful opens to `responder_access_log`; `request_record(...)` stores a public request after basic length and email checks.
- **Public request routing.** Because `doctor_requests.owner_id` is required, `request_record` accepts an optional owner token: a doctor link token, a card token or a person id. The public request page accepts `?owner=<token>`; a signed-in owner can omit it.

## What 0016 adds

- **Timeline trigger insert policy.** `timeline_insert_trigger` lets the timeline trigger owner insert an owner row under forced RLS, using the same `owner_id = current_person_id()` rule as `timeline_insert_own`.
- **Null-safe daily triggers.** `log_activity_event()` handles empty or odd activity values and skips negative distance/duration; `log_meal_event()` falls back to `Meal` when the description is blank.
- **Daily grants restored.** `activity_log` and `meal_log` keep select, insert, update and delete for authenticated users; `timeline_events` keeps select and insert.

## What 0017 adds

- **Card scan events.** Inserts on `card_views` write `card_scan` rows: public scans say `Someone opened your emergency card.` and response team opens say `A response team member opened your card.`
- **Responder and doctor opens.** Inserts on `responder_access_log` write `card_scan` rows: `A responder opened your record with a code.` or `A doctor opened your record with a code.`
- **Consent withdrawal.** Updating `consents.withdrawn_at` from null writes a `consent` row with summary `Consent withdrawn`; new consents write `Consent given`.
- **Clearer profile and card wording.** Profile steps get plain summaries; a card made right after revoking the old one is written as `Emergency card replaced`.
- **Emergency checks.** `log_emergency_check(p_what)` is executable by authenticated owners only and writes `kind = 'emergency'` with summary `Emergency check: ...`. Practice drills stay `drill`.
- **Trigger policy safety.** `timeline_insert_trigger` also allows the `postgres` trigger owner so forced RLS cannot reject a valid scan or opening event.

## What 0018 adds

- **Seen columns.** `card_views.seen_at`, `responder_access_log.seen_at` and `timeline_events.seen_at` track what the owner has seen. Existing rows are backfilled once when each column is first added.
- **Automatic seen state.** A before-insert trigger sets `seen_at = now()` for the owner's own events. `card_scan` and `emergency` events start with `seen_at = null` (unread).
- **Owner-only seen RPCs.** `mark_card_opens_seen()` marks the owner's unseen card views and responder/doctor opens seen; `mark_timeline_seen(p_up_to)` marks timeline events seen, all or up to a timestamp. RLS stays unchanged.

## What 0019 adds

- **Doctor request limit.** `request_record(...)` stores a session fingerprint in `doctor_requests.session_key` and returns `{ "status": "rate_limited" }` when that session already has five doctor requests in the last hour. The fingerprint uses the same request-header style as the card view throttle.
- **Team invite response limit.** `respond_to_team_invite(...)` allows ten changes in ten minutes per invite token, then returns `{ "status": "rate_limited" }`. The count is per invite, so one link cannot lock out another invite.

## What 0020 adds

- **Photo on responder and doctor records.** `redeem_responder_code(...)` and `redeem_doctor_code(...)` include `photo_url` in the `identity` object. The value comes from the existing `identities.photo_url` column. The public card read is unchanged and never returns a photo.

## What 0021 adds

- **Lab results (`lab_results`).** One row per owner result with a fixed marker, canonical unit, value, and test date. Owners can select, insert, update, and delete only their own rows; guests have no access. Each save or edit writes a `lab_report` timeline event. Values are stored in the canonical unit and converted for display by the app.

## Security model

### Who can read what

- **Owners (authenticated):** Row-level security limits every table to the signed-in person's own rows (`current_person_id()` or `auth.uid()` for identity). `identity_links` has no API policies and no grants, so it is only read by security-definer helpers.
- **Guests (anon):** No table privileges in `public`. Guests can only execute the intended public functions.
- **Stranger card scan:** `get_public_card(token)` returns the protected payload by default: no first name, no contact, no medical details, `protected: true`, `has_essentials`, country and card date. With `card_visibility = 'open'`, it returns the open card payload (first name, country, card date, ticked essentials and optional contact). It always logs a `card_views` row unless the card/session throttle is full.
- **Response team:** `get_team_invite(token)` returns only invite status and first names. `respond_to_team_invite(token, response)` confirms or removes an invite. `get_team_card(token)` returns the open card only for a confirmed invite and logs a `card_views` row with detail `Response team`.
- **Responders/hospitals:** `redeem_responder_code(card token, 3+3 code)` returns the full responder record after a valid code and logs `responder_access_log`. Wrong, locked or expired codes return status only.
- **Doctors:** `get_doctor_link_status(token)` returns only the link state; `redeem_doctor_code(token, code)` returns the summary record after a valid 3+3 code and logs `Doctor link opened` to `responder_access_log`. `request_record(...)` stores a public doctor request for the owner; no health data is returned to the public page.
- **Security definer functions:** All use `search_path = ''` and are owned by the database owner role, not anon or authenticated.

### Public function grants

- **anon and authenticated:** `get_public_card(text)`, `redeem_responder_code(text, text)`, `get_team_invite(text)`, `respond_to_team_invite(text, text)`, `get_team_card(text)`, `get_doctor_link_status(text)`, `redeem_doctor_code(text, text)`, `request_record(text, text, text, text, text)`.
- **authenticated only (doctor):** `create_doctor_link(text)`.
- **authenticated only:** `set_updated_at()`, `current_person_id()`, `has_consented()`, `handle_new_user()`, `log_consent()`, `log_profile_change()`, `handle_new_profile()`, `log_card_made()`, `log_card_revoked()`, `create_responder_code()`, `verify_responder_code()`, `log_activity_event()`, `log_meal_event()`.
- **public:** no function execution.

### Logs

- `card_views`: one row per public card opening, team card opening or throttled opening; `detail` is `Response team` for team links and null for scans. Owner can read their own card views.
- `responder_access_log`: one row per successful responder code open. Owner can read their own rows.
- `security_events`: sign-ins, sign-outs, two-step changes, recovery code use, device removal and security changes such as `Card visibility changed`. Owner can read and insert their own rows; no update or delete grant.
- `timeline_events`: append-only owner timeline written by triggers. Owner can read and insert; no update or delete grant.

### Run the audit

Open **Supabase → SQL Editor → New query**, paste `db/security_audit.sql`, and press **Run**. It returns one table with `check_name`, `status` (`PASS`, `FAIL` or `INFO`) and `detail`. The script is read-only and does not change any data or schema.
