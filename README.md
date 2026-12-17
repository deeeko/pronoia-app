# Pronoia

**Health with foresight.** One health companion that keeps your medical record, tracks your day, and takes charge in an emergency, wherever in the world you are.

Pronoia is a web app (an installable PWA, phone first) for the December 2026 buildathon. It makes no calls to an AI model and uses no paid services: the keyword check, the quick-log reader, the triage rules and every score run on fixed, reviewable rules and pure TypeScript.

## What Pronoia is

People keep their health in pieces: a hospital file they never see, a fitness app that knows nothing medical, and nothing at all for the moment something goes wrong. Pronoia puts those pieces in one place. You sign in, build a real medical profile, log your day, and get one clear thing to do. When an accident or sudden illness happens, you tell it what happened and it guides you step by step using everything it knows about you, calls the right local number when it is serious, and briefs the people who come to help.

The name is the Greek word for foresight: thinking ahead and making provision before it is needed. Each service is one tense of foresight: **Record** is what is known in advance, **Daily** is foresight practised a little every day, and **Emergency** is foresight paying off.

### The three services

| Service | What it is for | What sits under it |
| --- | --- | --- |
| **Record** | Who you are, medically | Medical profile · Labs and biological age · Timeline · Emergency card · Mail my doc |
| **Daily** | What you do each day | Move · Eat · Rest · Measure · Connect |
| **Emergency** | When something goes wrong | Tell what happened · Guided first aid · Call · Map · My response team · Handover · Recovery |

- **Record is the foundation.** It is built once at sign-up and grows over time.
- **Daily keeps it current.** Every log updates the record and the scores.
- **Emergency uses both.** Guidance is personalised from the record, and the day's logs fill in what a medic would ask.

### Who it is for: the five views

Only the owner has an account. The other four are web pages that open in a phone's browser from a scan or a link, with no app to install.

| View | Who | Opens with | Shows |
| --- | --- | --- | --- |
| **Owner app** | The owner | Google sign-in | Everything: Home, Record, Daily, Emergency, Settings |
| **Bystander** | A stranger helping | A scan of the emergency card, or nothing ("someone else") | The essentials the owner chose, big-button questions and first-aid steps |
| **Responder** | A paramedic or medic | The card, the incident link or a QR code, then a responder code | The incident first; after the code, the full record, handover and clinical calculators |
| **Doctor** | The owner's doctor | An emailed link plus a code the owner gives them | The summary the owner chose to send |
| **Response team** | Family, friends, the owner's doctor | The link in an alert | Live location and status only, and the code for the paramedic |

Every time one of the four guest views opens an owner's information, it is written to that owner's access log.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Phone or laptop browser (installable PWA)"]
    UI["Screens: app/ + components/ui/"]
    OFF["Offline store: IndexedDB (Dexie) + service worker (Serwist)"]
    DEV["On-device readers: quick log, keyword check, camera pulse"]
  end

  subgraph Vercel["Next.js on Vercel"]
    FN["Function layer: one function per action, typed input and output"]
    SRV["Server routes: guest views, callbacks, documents"]
    ENG["Engine (pure TypeScript maths) + rule tables (JSON)"]
  end

  subgraph Supabase["Supabase"]
    AUTH["Auth: Google sign-in (PKCE), sessions in HTTP-only cookies"]
    DB["Postgres + row-level security"]
    RT["Realtime: live incident, team view"]
  end

  EXT["OpenStreetMap: Nominatim, Overpass, OSRM"]
  MAIL["Transactional email"]

  UI --> FN
  OFF <--> UI
  DEV --> FN
  FN --> ENG
  FN --> DB
  FN --> AUTH
  SRV --> DB
  SRV --> MAIL
  FN --> EXT
  DB --> RT
  RT --> UI
```

### Next.js PWA on Vercel

One codebase for phone and desktop (Next.js App Router, React, TypeScript in strict mode), installable as a web app. Vercel hosts it and runs the server routes. The service worker caches the app shell, first-aid steps, the emergency card and the local numbers so they work with no signal.

What is in place now (phases B1 to B3):

- **App Router, server first.** Protected screens under `app/app/` and the joining screens under `app/join/` are Server Components. Their layouts (`app/app/layout.tsx`, `app/join/layout.tsx`) check the session and consent on the server before anything renders, so a signed-out visitor never sees a flash of the app.
- **Session keeper (`proxy.ts`).** This is the Next.js 16 replacement for `middleware.ts`. It runs on every page request (skipping static assets), refreshes the Supabase session if it has expired, and passes the updated cookies to both the browser and the downstream server components. When Supabase is not configured yet it does nothing, so the site still builds and renders.
- **Two Supabase clients (`lib/supabase/`).** `server.ts` is for Server Components, Route Handlers and Server Actions; it reads and writes the session in secure HTTP-only cookies through `@supabase/ssr`. `client.ts` is the browser client for client components. Both read their settings from `config.ts`, which holds the environment variable **names** only and checks that the two public ones are present.
- **Server Actions** handle writes that need a signed-in owner (for example agreeing to consent in `app/consent/actions.ts`).

### Supabase (Postgres, Google sign-in, row-level security)

- **Postgres** holds the data model below. Every table that holds a person's data has an owner column and row-level security.
- **Auth** uses Google as the only provider, the authorisation-code flow with PKCE, completed on a callback route; the session lives in secure HTTP-only cookies so server routes can read it. Google supplies only name, email and photo.
- **Realtime** carries live incident status to the response team view (later phase).
- **Storage** is not used for health data in the buildathon build.

### How sign-in works, end to end

1. **Start.** The teal dock button on `/signin` links to `/auth/google`. That route (`app/auth/google/route.ts`) asks Supabase Auth to begin the Google OAuth flow with PKCE and `prompt=select_account`, sending the browser to Google. If Supabase is not configured or the request fails, the visitor is sent back to `/signin?problem=failed` (or `?problem=failed&reason=not-ready` / `reason=oauth`).
2. **Google.** The person chooses their Google account and consents to share basic profile and email. Google sends the browser back to Supabase, which redirects to `/auth/callback` with an authorisation `code` (or `?error=access_denied` if they cancelled).
3. **Callback.** `app/auth/callback/route.ts` handles it:
   - `error=access_denied` → `/signin?problem=cancelled`; any other error or a missing code → `/signin?problem=failed`.
   - Otherwise it calls `supabase.auth.exchangeCodeForSession(code)`, which trades the code for a session stored in secure HTTP-only cookies.
   - It reads the signed-in user with `auth.getUser()`. On a brand-new account, the database trigger `on_auth_user_created` (`handle_new_user()`) has already written the `identities` row, the random `person_id` link and an empty `profiles` row in the same step.
   - It calls the database function `has_consented()` to decide where to land: new owners (no consent on record) go to `/consent`. Returning owners go to the first needed joining step that is not done yet (`resumePath()` in `lib/joining.ts`, e.g. `/join/2`), or to `/app` once steps 1, 2, 3 and 8 are all done.
4. **Consent.** `/consent` is a server-rendered screen in the shared joining shell (`components/ui/join-shell.tsx`). It requires a signed-in user (otherwise `/signin`) and stays readable after agreeing, so Back from step 1 lands here; agreeing again changes nothing. Pressing **I agree** runs the Server Action `agreeToConsent`, which inserts one `consents` row (kind `account_and_privacy`, wording version from `lib/consent.ts`, region from the profile's home country). A trigger writes the matching `timeline_events` row in the same transaction. Then the owner lands on joining step 1 (`/join/1`).
5. **Every request afterwards.** `proxy.ts` refreshes the session. `/app/*` and `/join/*` re-check the session and consent on the server: no session → `/signin`, no consent → `/consent`. If Supabase is not configured at all, `/app`, `/consent` and `/join` redirect to `/signin`.
6. **Sign out.** The sign-out button posts to `/auth/signout`, which calls `supabase.auth.signOut()` (clearing the session cookies) and redirects to `/signin` with status 303.

Google is only asked for name, email and photo. Nothing from the health record is sent to Google.

### The joining flow (phase B2)

Joining is four needed steps — 1, 2, 3 and 8 — in the shared joining shell (`components/ui/join-shell.tsx`). Steps 4–7 (history, lifestyle, people, wishes) stay "Later, from Record" and are never ticked during joining. Progress is kept in `profiles.profile_steps_completed` as step keys (`identity`, `body`, `essentials`, `history`, `lifestyle`, `people`, `wishes`, `sharing`; `lib/joining.ts`), and every answer saves as you go through Server Actions in `app/join/actions.ts`.

| Route | Step | What happens |
| --- | --- | --- |
| `/join` | — | Redirects to the first needed step not done yet (`resumePath()`), or `/app` when all four are done |
| `/join/1` | Who you are | Full name, date of birth (kept in full in `identities.date_of_birth`; `profiles` keeps birth month and year), sex at birth (Female / Male / Intersex, starting and clearable to "Not answered"), and the Google photo (`lib/identity.ts` holds the rules, including the adults-only check). Back goes to `/consent`. Next marks `identity` done and goes to step 2 |
| `/join/2` | Your body | Height, weight and optional waist in the units of the home country's region pack (weight in kg or lb only, `lib/body.ts`). Values are converted to metric before saving; the chosen units are stored for display only. Next marks `body` done and goes to step 3 |
| `/join/3` | Emergency essentials | The six things a paramedic asks first: blood group, allergies, medicines, conditions, implants and devices, pregnancy. Every one starts "Not answered"; the four lists are `none` / `listed` / `not_answered` and each listed item can be added or removed. Pregnancy is Yes / No / Not answered. Medicine names are suggested and checked against the bundled list (`lib/medicines.ts`, see below). Next marks `essentials` done and goes to step 8 |
| `/join/8` | What a stranger sees | One tick per essential (all off by default) with the owner's own answer underneath and a live preview of the emergency card front (`lib/card.ts` decides every line, shared by the screen, the print-out and the lock-screen picture). Ticks save as they change. **Make my card** writes all six ticks, creates the `emergency_cards` row if there is no active card, marks `sharing` done and goes to `/join/ready` |
| `/join/ready` | Your card is ready | Shows the finished card: tap to turn it over, **Print it** (both sides at wallet size, card only), **Make it your lock screen** (a 1170 × 2532 PNG drawn in the browser, nothing uploaded) and **Go to Home**. Without an active card it redirects to `/join/8` |

The joining layout (`app/join/layout.tsx`) requires a signed-in owner with consent, like `/app/*`. The consent screen, all four steps and the card-ready screen use the same shell: on phones the top bar with "Step N of 8", the red Emergency button and the bottom action bar; on laptops the dark teal panel with the step list and a lead line per screen. Where the mock-ups and `UI-BRIEF.md` differ, the approved decisions in [`docs/PHASE-B-DECISIONS.md`](./docs/PHASE-B-DECISIONS.md) win.

### The medicine list (`content/medicines/generic-names.json`)

Step 3 suggests generic medicine names as the owner types and checks a typed name against a small bundled list of 98 names, read through `lib/medicines.ts` (`suggestMedicines()` offers names starting with the text first, then names containing it; `isRecognisedMedicine()` matches after trimming and lower-casing). The list is drawn from the **WHO Model List of Essential Medicines (23rd list, 2023)** and the World Health Organization's **International Nonproprietary Names (INN)**, with common alternative generic names (for example acetaminophen and epinephrine) so either spelling is recognised. It is not a complete formulary: a name that is not on it is kept exactly as typed and shown as "Could not be checked against the medicine list".

### The QR code (`components/card/qr.tsx`)

The emergency card's QR code is drawn in the app with `qrcode-generator` (Kazuhiko Arase, MIT) — nothing is sent to an outside service. `qrModules()` asks the library for an error-correction-M code of automatic size; `QrSvg` turns the modules into one SVG path in card teal with a one-module margin for the screen and print, and `components/card/lock-screen.ts` reads the same modules to draw the lock-screen PNG on a canvas. Before the card is made the preview encodes the site address; once the card exists it encodes `cardUrl(siteUrl(), publicToken)` — `/c/<token>` on the public address (`lib/site.ts`: `NEXT_PUBLIC_SITE_URL`, else the Vercel URL, else localhost). The stranger's page at `/c/[code]` is built in phase C.

### The engine (`engine/`)

Every formula is one pure function that takes named inputs with units and returns the same six parts every time: value and unit, standard uncertainty (turned into a range on screen), inputs used, formula identifier and version, source, and flags. A formula registry holds each formula's inputs, valid ranges, source and reference test vectors, so "show the working" is a read of the registry. The engine imports nothing from outside itself; no network, database, clock or randomness.

Formulas (TECHNICAL.md section 4):

| Area | Formulas |
| --- | --- |
| Body and energy | Body-mass index, waist-to-height ratio, resting energy (Mifflin-St Jeor), activity energy (MET × kg × hours), daily energy target, macronutrient ranges, weekly activity against 150–300 minutes (WHO 2020), pace, speed |
| Labs and scores | PhenoAge from nine blood markers and age (Levine et al., 2018) with exact waterfall decomposition, unit conversion between conventional and SI units, fitness age in words (HUNT), risk-equivalent years, personal baseline and deviation, readiness score |
| Daily | Meal glucose curve (Bergman minimal model), meal plan rules |
| Emergency and responder | Triage category (START), Glasgow Coma Scale, Revised Trauma Score, shock index, Parkland formula, compression beat, travel time, response latency |

Missing input gives "not enough data", never a default or zero. Inputs outside a formula's valid range produce a flag and a reason, not a number.

#### Body formulas in `engine/body.ts` (phase B2)

The body step uses two formulas. Both live in `engine/body.ts` as pure functions returning the same result shape: `ok` (value, display text, note, formula info), `missing` (the names of the inputs that are absent) or `out_of_range` (a reason, never a number). Each carries an id, version, name, expression and source:

| Formula | Id / version | Expression | Rounding | Note | Valid range | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Body-mass index | `body_mass_index` 1.0.0 | weight (kg) ÷ height (m)² | one decimal | WHO bands: under 18.5, 18.5–24.9, 25–29.9, 30 and over | height 120–230 cm, weight 30–300 kg | WHO Technical Report Series 894, 2000 |
| Waist-to-height ratio | `waist_to_height_ratio` 1.0.0 | waist ÷ height, same unit | two decimals | under 0.5 is the healthy line; 0.5 or over is above it | height 120–230 cm, waist 30–300 cm | Ashwell, Gunn and Gibson, Obesity Reviews, 2012 |

`roundTo()` rounds half up at the requested decimal place. The valid ranges are the adult ranges for showing a result; the wider storage limits (height 50–280 cm, weight 10–500 kg, waist 30–300 cm) are enforced in `lib/body.ts` and the database check constraints. `lib/body.ts` holds the unit choices (height cm or ft and in, weight kg or lb, no stone), the conversions (`CM_PER_IN = 2.54`, `LB_PER_KG = 2.2046226218`), the defaults per region pack (US starts in ft/in and lb, everywhere else in cm and kg) and the conversion back to metric before saving, so the database only ever stores cm and kg. The screen calls the same functions as the server, so the preview and the saved value always agree.

### The rule tables (`rules/`)

Rules are data: each table is a JSON file read by one small interpreter that has no loops and no arithmetic beyond comparisons. Every decision is logged with the identifiers of the rules that fired, so an incident can be replayed exactly.

| Table | Decides |
| --- | --- |
| **Red flags** | The urgency level and which protocol opens |
| **Questions** | Which fixed question to ask when a fact that matters is unknown |
| **Personalisation** | Changes to the protocol from the Record (for example, aspirin removed for an allergy; a blood-thinner warning added for bleeding) |
| **Escalation** | What raises the level during an incident |
| **Critical lab values** | When to hide the biological age and send the owner to a clinician |
| **Record-aware advice** | What Daily may not suggest (allergens never in a meal plan, and so on) |
| **Readiness** | The checklist and its weights |
| **Destination** | The kind of place for each level: emergency department, clinic, pharmacy |

The interpreter guarantees: urgency levels only go up automatically (only the person using the app can lower one, and that is logged); unknown is never treated as safe; a tile sets a floor; no rule means no advice (the app shows local numbers and the map, never improvisation); every table is versioned and an incident stores the versions it ran under.

### The function layer (`functions/`)

Every action in Pronoia is one function with a name, an input schema, an output schema, a permission and a single implementation. Screens call it through a typed client. Each function declares who may call it (owner, guest bystander, guest responder, guest doctor, public), its effect (read, write, or send outside), whether it needs an explicit confirmation, its offline behaviour and its sensitivity.

- One write path: a writing function does so in one database transaction, and a trigger writes the timeline row in the same transaction.
- Idempotent writes: every write carries an identifier made on the device, so a retry from the offline queue stores it once.
- Computed results are stored with their formula version.
- Errors are typed: not signed in, not allowed, invalid input, needs a connection, outside service failed, blocked by a rule.

Function areas: Profile, Scores, Labs, Timeline, Daily, Pulse, Circle, Region, Places, Emergency, Team, Responder, Sharing, Card, Documents, Security, Settings (full list in TECHNICAL.md section 6.2).

### The data model (`db/`)

PostgreSQL on Supabase. Times are stored in UTC; identifiers are random UUIDs. Tables are grouped as follows (full columns in TECHNICAL.md section 7):

| Group | Tables |
| --- | --- |
| Person and Record | `identities`, `identity_links`, `profiles`, `allergies`, `medications`, `conditions`, `devices`, `procedures`, `family_history`, `immunisations`, `lifestyle`, `contacts`, `wishes`, `sharing_settings`, `consents` |
| Labs and scores | `lab_reports`, `lab_values`, `results` |
| Daily | `activities`, `meals`, `meal_items`, `meal_plans`, `sleep_logs`, `readings`, `contact_events` |
| Emergency | `incidents`, `incident_facts`, `incident_events`, `incident_positions`, `handovers`, `recovery_checkins` |
| Access and sharing | `emergency_cards`, `responder_codes`, `shares`, `doctor_requests`, `access_log`, `alerts` |
| System | `timeline_events`, `region_state`, `place_cache`, `write_receipts`, `preferences`, `device_preferences` |
| Security | `security_settings`, `recovery_codes`, `devices`, `security_events` |

- **The one timeline:** `timeline_events` is a real table filled by triggers; a screen lists events from it and follows the pointer for detail.
- **Row-level security:** no table is readable without a policy. The signed-in owner reads and writes their own rows. Guests (card scan, bystander, responder, response team, doctor) get narrow, short-lived tokens from server routes, which check the token first and log every view to `access_log`. Link and card codes are random (at least 128 bits) and only their SHA-256 hash is stored.
- **Logs that cannot be edited:** `access_log` and `security_events` accept new rows only.
- **Export and delete:** one archive of everything, and one database function that removes all of the owner's rows and their sign-in account.

#### What exists now (phase B1)

The full database notes, the migration table and how to apply a migration live in [`db/README.md`](./db/README.md). The first migration, `db/migrations/0001_phase_b_identity_record.sql`, creates the foundation the sign-in and consent flows use:

| Table | Holds | Who can reach it |
| --- | --- | --- |
| `identities` | Name, email, photo, exact date of birth — keyed by the Supabase sign-in account (`auth.users.id`) | The signed-in owner: select, insert, update their own row |
| `identity_links` | The only place the sign-in account and the random `person_id` meet | No API access at all; only the security-definer functions read it |
| `profiles` | The person without their name: birth month and year, sex, country, units, language, completed joining steps, blood group, pregnancy, and the status (`none` / `listed` / `not_answered`) of allergies, medications, conditions and devices | The signed-in owner, by `person_id = current_person_id()` |
| `allergies`, `medications`, `conditions`, `devices` | The four listed essentials, each row owned by `owner_id` (the `person_id`) | The signed-in owner, by `owner_id = current_person_id()` |
| `consents` | What was agreed: kind, wording version, region, when, and when withdrawn. One row per owner and kind | The signed-in owner: select, insert, update (withdrawal sets `withdrawn_at`); never deleted by the app |
| `timeline_events` | The one timeline. Triggers write a row when a consent is inserted or a profile step is saved, in the same transaction | The signed-in owner: select and insert only, so the log cannot be edited |

Security rules enforced by that migration:

- **Row-level security is on for every table.** Guests (`anon`) have every grant revoked on all of these tables and no policies, so an unauthenticated request reads nothing.
- **Identity is kept apart from health data.** Every health table carries only the random `person_id`. The signed-in owner's identifier is resolved by `current_person_id()`, a security-definer function that looks up `identity_links` for `auth.uid()`; row-level security compares each row's owner against it.
- **Functions:** `current_person_id()` (the caller's random person id), `has_consented()` (true when the caller has a non-withdrawn consent — used by the callback, the consent page and the `/app` layout) and `handle_new_user()` (the `on_auth_user_created` trigger that creates the identity row, the person link and an empty profile on first sign-in). All are security definer with `search_path` pinned empty.
- **Triggers:** `consents_timeline` and `profiles_timeline` write the timeline row in the same transaction as the change; `identities_updated_at` and `profiles_updated_at` keep `updated_at` current.
- **Backfill:** the migration ends with idempotent inserts that give any account already in `auth.users` (for example a test sign-in made before the SQL was applied) its identity row, person link and empty profile.
- **Re-runnable:** tables use `if not exists`, policies and triggers are dropped and recreated, functions use `create or replace`, so the file can be applied again safely.

#### What exists now (phase B2)

The second migration, `db/migrations/0002_phase_b_body_sharing_card.sql`, needs 0001 and adds the body, sharing and emergency-card tables (notes in [`db/README.md`](./db/README.md)):

| Table | Holds | Who can reach it |
| --- | --- | --- |
| `body_metrics` | One row per person: height, weight and waist, always stored in metric (`height_cm`, `weight_kg`, `waist_cm`) with range checks; the unit the owner chose is kept only for display (`height_unit` is `cm` or `ft_in`, `weight_unit` is `kg` or `lb`) | The signed-in owner, by `person_id = current_person_id()`: select, insert, update |
| `sharing_choices` | One row per person with one boolean per essential (`share_blood_group`, `share_allergies`, `share_medications`, `share_conditions`, `share_devices`, `share_pregnancy`), all `false` by default so nothing is shared until the owner ticks it | The signed-in owner: select, insert, update |
| `emergency_cards` | One row per card: `owner_id`, `public_token` (64 random hex characters from two random UUIDs, about 244 random bits, unique), `created_at`, `revoked_at`. A partial unique index allows only one active card per person; a revoked card keeps its row | The signed-in owner: select, and insert of `owner_id` only — the token, `created_at` and `revoked_at` always come from the database. No update, delete or public read yet (revoking and the bystander page come in phase C) |

Security and behaviour added by 0002:

- **Rows made for you.** The `profiles_create_rows` trigger (`handle_new_profile()`) creates the body and sharing rows whenever a profile is created, and the backfill does the same for profiles that existed before 0002; the app only ever updates these rows.
- **Timeline.** `log_profile_change()` is replaced so each step newly added to `profile_steps_completed` gets its own event: `body` → "Body saved", `essentials` → "Emergency essentials saved", any other step → "Profile step saved". Steps are recorded when the owner presses Next, never on each saved-as-you-go answer. Inserting a card writes "Emergency card made" (`log_card_made()`). All in the same transaction.
- **Row-level security** is on for all three tables, owner only; guests (`anon`) have every grant revoked. `body_metrics_updated_at` and `sharing_choices_updated_at` keep `updated_at` current.

### Sign-in, roles and access

- **Google sign-in through Supabase** is the only sign-in. One tap creates the account; no password.
- **Identity is kept apart from health data.** `identities` (name, email, photo, exact date of birth) sits in a locked part of the database. Every health table carries only a random person identifier, and `identity_links` is the only place the two meet. Row-level security compares each row's person identifier with the answer of one database function that looks up the caller's link.
- **Two-step verification** adds a Pronoia-owned second key (an authenticator app, recovery codes, a 72-hour reset wait). Sharing, mailing and exporting are locked until it is on. It is never asked for on the red button, first-aid steps, local numbers or the emergency card.
- **Guests** present something (a card code, an incident link, a share link, an alert link) and receive a narrow token for one incident or one share.
- **Responder code:** a six-digit code made for each emergency when it reaches Urgent or Dire, shown as 3+3, ending with the incident or after 60 minutes, locking after five wrong tries.

### Offline use

First-aid steps, the emergency card and the local emergency numbers are stored on the phone so they work with no connection. Logs made offline queue and sync when the connection returns (idempotent writes). The app shows a slim offline band under the top bar: "Offline. First aid, your card and local numbers still work."

### The emergency card and its QR code

The QR code holds a web address containing the card code, plus the essentials as text, so a scan opens the bystander view and a phone with no signal can still show the essentials. The printed wallet card and sticker carry the essentials as text too. A skipped essential prints as "not answered", never a blank. The owner can rotate the code, which makes every old printout stop opening anything. No code is ever printed on the card.

Phase B2 builds the card itself: the sharing ticks on step 8 choose what shows, `lib/card.ts` turns the owner's answers into the card front (blood group in leaf green as the one large item, then one line per ticked item — "No known allergies", "Allergic to penicillin", "Takes metformin", "Lives with asthma", "Has a pacemaker", "Pregnant", or "… not answered" when ticked but skipped), and the same card draws on screen (`components/card/card-faces.tsx`), in print (`.card-print` in `app/globals.css`) and on the lock-screen picture. The QR code is made in the app with `qrcode-generator`; nothing is uploaded. The card back shows the four lines a stranger can expect (full record with the code, handover report, the code made for this emergency, every view logged).

### The guest views

- **Bystander** (`/c/[code]`): the essentials the owner chose, big-button questions, first aid one step at a time, and a call button.
- **Responder** (`/r/[incident]`): the incident first; after the responder code, the full record, the SELF-writing SAMPLE history, the handover in the country's format, and the clinical calculators.
- **Doctor** (`/d/[link]`, plus the public request page `/ask/[code]`): the code entry, then the summary the owner chose to send, with its download.
- **Response team** (`/t/[link]`): live location on a map, status in words, last updated, and the code for the paramedic.
- **Contact confirmation** (`/confirm/[token]`): confirm being on the response team, or remove me.

## Privacy and safety

What is stored: the account's name, email and photo from Google; the medical record (identity, body measures, emergency essentials, history, lifestyle, people, wishes); the day's logs; lab values and scores; incidents; response-team contacts; shared links; and the access log.

Who can see it:

- **Only you**, until you choose to share.
- **A stranger who scans your card** sees only the essentials you chose to show.
- **A verified responder** sees the full record only with the code made for that emergency, for a limited time.
- **Your response team** sees live location and status, and the code for the paramedic, nothing else from the record.
- **Your doctor** sees only the summary you send, with a code you give them yourself.
- **Every view is logged** in the access log, which cannot be edited.

What never happens:

- No advertising, no selling data, no tracking. Only essential cookies.
- Health data never goes to Google; Google gives only name, email and photo.
- Names and email addresses are stored apart from health data and linked only by a random number.
- Lab reports are cleaned of personal details on the phone before they are read and the file is never stored.
- Messaging content never leaves the phone (only a hashed contact, time, direction and length bucket are kept).
- Location is used only with permission, and can be turned off and set by hand.

**Fixed rules decide urgency, never a model.** The red-flag table decides whether a situation is dire. First-aid text and warnings are fixed; steps are chosen by fixed rules and nothing improvises. **Pronoia gives guidance, not diagnosis:** everything is first-aid guidance and estimates, it does not replace emergency services, and in an emergency the call-taker's instructions come first. The red button, the first-aid steps, the local numbers and the emergency card never ask for a code or a sign-in.

## Build status

The build follows `design-reference/UI-BRIEF.md`, phases A to G. Every screen in `DESIGN-SCREENS.md` is tracked by number in [`SCREENS-CHECKLIST.md`](./SCREENS-CHECKLIST.md).

| Phase | What | Tier | Status |
| --- | --- | --- | --- |
| **A** | Project set-up, design system, app shell, landing page, public pages | T1 | **Done** |
| **B** | Sign-in, consent, profile steps 1, 2, 3 and 8, dashboard, timeline | T1 | **Done** (B1: sign-in, database, protected app, consent; B2: joining steps 1, 2, 3 and 8, emergency card, body formulas, migration 0002; B3: Home dashboard, timeline, polish fixes) |
| **C** | Emergency on the owner's phone, emergency card, bystander view | T1 | Planned |
| **D** | Daily: quick log, activity, meals, weekly target | T1 | Planned |
| **E** | Live on Vercel, Google sign-in published, polish pass (Tier 1 done) | T1 | Planned |
| **F** | Guides and drill, response team and alerts, responder and doctor views, labs and biological age, settings and security, rest of the profile, outside-the-app items | T2 | Planned |
| **G** | Lab trend, access log, sleep, manual readings, fitness age, glucose curve, My circle, calculators, incident report, travel notice and translated profile | T3 | Planned |

### What phase A contains

- **Design system** (`app/globals.css`, `components/ui/`, [`docs/DESIGN-LANGUAGE.md`](./docs/DESIGN-LANGUAGE.md)): Clinic teal and leaf (eight colours, tints mixed from them, no black), logo depth, shadcn/ui variables mapped to the palette, type from an 18px base (Nunito 800, Nunito Sans, DM Mono, Unbounded), and components: buttons, Google button in the teal dock, fields, six-digit code entry, toggles, tiles, cards, rows, tags, progress, step progress, sheets, notices, timers, score badge, urgency badge, charts (weekly bars, trend line, waterfall), QR block, states and permission asks.
- **Shared public shell**: header with the wordmark and Sign in / Emergency help (leaving out only the current page's button), compact dark teal footer, and the custom 404 page.
- **Landing page** (`/`): wordmark with the spark dot, care orbit, statement line, three services with phone screens, flipping emergency card, response team alert, country switcher, rules it keeps, footer; share image (1200×630) and icon; reduced motion respected.
- **Public pages**: `/signin` (two columns on laptops, short panel on top on phones, Continue with Google in the teal dock, problem states cancelled / failed / under 18), `/privacy`, `/terms`, `/cookies`, `/help` (someone else, no account, local number from location or country picker).
- **Owner app shell** (`/app`): top bar with logo tile and title, red Emergency button with the local number, bottom menu on phones, left rail on laptops, offline band.
- **Region packs** started in `content/regions/packs.json` (eight countries plus a global default of 112; numbers provisional until verified).
- **Docs**: `docs/DESIGN-LANGUAGE.md` and `SCREENS-CHECKLIST.md`.

### What phase B1 contains

- **Supabase client and proxy**: `lib/supabase/config.ts`, `client.ts`, `server.ts`, and `proxy.ts` (session refresh on every request; no-op until Supabase is configured).
- **Google sign-in end to end**: `/auth/google` starts the PKCE flow, `/auth/callback` finishes it and routes new owners to `/consent` and returning owners to `/app`, `/auth/signout` clears the session and returns to `/signin`.
- **Database migration** `db/migrations/0001_phase_b_identity_record.sql`: `identities`, `identity_links`, `profiles`, `allergies`, `medications`, `conditions`, `devices`, `consents` and `timeline_events`, the functions `current_person_id()`, `has_consented()` and `handle_new_user()`, triggers, row-level security on every table, and backfill for existing accounts. Details in [`db/README.md`](./db/README.md).
- **Protected owner app**: every `/app/*` page requires a signed-in owner with consent; `/app` greets the owner by first name and shows the essentials summary from `components/app/essentials-summary.tsx` (every essential starts as "Not answered"); `/app/timeline` reads `timeline_events`; sign-out lives in the app shell.
- **Consent screen** `/consent` in the shared joining shell (`components/ui/join-shell.tsx`, reused by profile steps 1–8), the consent wording (`components/ui/consent-content.tsx`), the form and Server Action (`components/ui/consent-form.tsx`, `app/consent/actions.ts`) and the wording version constant (`lib/consent.ts`).

### What phase B2 contains

- **Joining shell** (`components/ui/join-shell.tsx`): lead line per screen, done steps ticked in leaf green (steps 4–7 never ticked, always "Later, from Record"), current step highlighted, phone top bar with "Step N of 8" and its bar, laptop panel with the eight steps, and a wide layout for step 8.
- **Joining steps 1, 2, 3 and 8** and the **card-ready screen**: routes `/join`, `/join/1`, `/join/2`, `/join/3`, `/join/8` and `/join/ready`, with the forms in `components/join/` (`identity-form.tsx`, `body-form.tsx`, `essentials-form.tsx`, `sharing-form.tsx`, `card-ready.tsx`, `join-footer.tsx`, `save-status.tsx`), the Server Actions in `app/join/actions.ts` and the shared rules in `lib/identity.ts`, `lib/body.ts`, `lib/essentials.ts`, `lib/card.ts`, `lib/joining.ts`, `lib/medicines.ts`, `lib/site.ts`.
- **Sign-in and consent wiring**: agreeing to consent now goes to `/join/1`; returning owners with unfinished joining resume at their next needed step; the consent screen stays readable after agreeing so Back from step 1 lands there.
- **Body formulas** (`engine/body.ts`): body-mass index and waist-to-height ratio with versions, sources, valid ranges, missing-input and out-of-range results (details above).
- **Medicine list** (`content/medicines/generic-names.json`, `lib/medicines.ts`): 98 generic names from the WHO Model List of Essential Medicines and INN, used for suggestions and the recognition check.
- **Emergency card**: the card faces (`components/card/card-faces.tsx`), the QR code (`components/card/qr.tsx`, drawn with `qrcode-generator`), the lock-screen picture (`components/card/lock-screen.ts`) and the print styles; `lib/card.ts` builds the card front and `lib/data/card.ts` reads the owner's sharing ticks and active card.
- **Database migration** `db/migrations/0002_phase_b_body_sharing_card.sql`: `body_metrics`, `sharing_choices`, `emergency_cards`, `handle_new_profile()`, the updated `log_profile_change()`, `log_card_made()`, triggers, row-level security and backfill. Details in [`db/README.md`](./db/README.md).
- **Approved decisions**: [`docs/PHASE-B-DECISIONS.md`](./docs/PHASE-B-DECISIONS.md) records where phase B follows the decisions over the mock-ups (pregnancy answers, sex at birth, photo, kg/lb only, empty states on Home, timeline wording, joining shell, leaf green as text only on the card tile).
- **Fixes**: the landing services section no longer touches detached panels or tabs on unmount, and the sign-in page no longer shows the spark twice on laptops.
- **Tests and checks**: verified in a real browser at 320–1920 wide, including the card print-out and lock-screen picture.

### What phase B3 contains

**Home, the dashboard (`/app`).** `app/app/page.tsx` reads the owner's identity, profile, essential counts, severe-allergy count and active card, and hands them to `components/home/dashboard.tsx`; the wording and arithmetic live in `lib/home.ts` (pure functions, so nothing invents a number). The page is one column on phones and two on laptops (Log your day and This week on the left, Your record and Emergency on the right).

| Card | What it reads | Until phase D |
| --- | --- | --- |
| Greeting (`components/home/today.tsx`) | "Good morning / afternoon / evening" from the owner's own clock, the first name from the Google name, today's date ("Thu 17 Dec") in DM Mono | The greeting shows "Hello" and the date is blank until the browser takes over; the server cannot know the time zone |
| Pick up where you left off | Shown only while joining is unfinished: "Step N of 8, <step>" from the first needed step not done yet, linking to `resumePath()` | — |
| Log your day | The quick-log textarea and mic button | Both are disabled, with "Logging opens soon." and a disabled **Log it**; quick log arrives in phase D |
| This week | Active minutes against the 150-minute weekly target, a progress bar, Mon–Sun bars with a leaf dot over today, meals logged, days logged | Every number is a real zero and the bars are empty, with "Nothing logged this week yet. Your days show here once logging opens." |
| Your record | Record progress from `profiles.profile_steps_completed` ("N of 8 steps", percent, bar), blood group, allergies (with "three severe" wording from `allergiesValue()`), medicines and conditions; "Next: …" names the first step not done, or "Open your record" when all eight are done; links to `/app/record` | Any essential not filled in reads "Not answered" in italic, never a blank |
| Emergency | The red Emergency button to `/app/emergency`, the local number from the home country's region pack ("Local number, Nigeria", or "Local number" for the global default), and the card tile to `/join/ready` showing "Printed Dec 2026" or "Not made yet" | — |

The Guides link in the rail and the "Take a short look round" card stay hidden until phase F (PHASE-B-DECISIONS 4). Phones have no Timeline in the bottom menu, so Home adds a quiet underlined **See your timeline** link under This week, on phones only (hidden from 1024 wide up, where Timeline is in the left rail); it keeps a 44px tap target.

**Timeline (`/app/timeline`).** `lib/timeline.ts` maps every row of `timeline_events` to screen wording (PHASE-B-DECISIONS 5), newest first, and `components/app/timeline.tsx` draws the list. The page reads every event for the signed-in owner (row-level security scopes it), plus the owner's essential counts and sharing ticks for the detail lines.

| Database kind (and trigger summary) | Screen title | Detail line |
| --- | --- | --- |
| `consent` ("Consent agreed") | You joined Pronoia | Record · consent given |
| `body` ("Body saved") | Body measures saved | Record · height and weight |
| `essentials` ("Emergency essentials saved") | Emergency essentials saved | Record · counts of the owner's listed allergies, medicines, conditions and devices ("Record · 6 allergies, 3 medicines"); "Record · none listed" when none |
| `card` ("Emergency card made") | Your emergency card was made | "Shows blood group and allergies", built from the owner's sharing ticks ("Shows nothing yet" when none is ticked) |
| `profile` ("Profile step saved") | Profile step saved | Record · profile |
| Later-phase kinds (`meal`, `activity`, `sleep`, `reading`, `daily`; `drill`, `incident`, `emergency`; `card_scan`, `scan`; `lab_report`, `lab`) | The row's own summary | Daily, Emergency, Card scan or Lab report |

- **Filters:** pills for All, Daily, Record, Emergencies and drills, Card scans and Lab reports (`role="group"`, `aria-pressed`). On phones the row scrolls sideways edge to edge; on laptops it sits in the content column. A filter with no events shows the empty state.
- **Days:** events are grouped by the day they happened in the owner's own time zone: "Today" and "Yesterday" with the date ("Wed 16 Dec"), older days by weekday name with the date ("14 Dec"), the date in DM Mono. The first paint uses UTC so server and browser agree, then switches to the owner's clock once the page is in the browser, as on Home. Times are 24-hour ("08:15") in DM Mono.
- **Rows:** an icon tile (leaf tint for daily logs, sea tint for record, card scans and lab reports, red tint for emergencies and drills, the logo tile with the spark for the card), a Nunito 800 title, one small detail line, the time and a chevron. Each row is a link: record events open `/app/record`, the card opens `/join/ready`, daily logs open `/app/daily`, emergencies and drills open `/app/emergency`, card scans open `/app/settings` and lab reports open `/app/record`.
- **Empty state:** the logo tile (gently floating; stopped under reduced motion), "Nothing here yet", "Everything you log, save or scan shows up here, newest first." and the button **Log your first day** to `/app`.

**Polish fixes in B3.**

- Top bar titles on every app and joining screen wrap only between words, never mid-word; below 360 wide the title is 17px so a single word such as "Timeline" still fits on one line. The Home title stays hidden below 360 wide (kept for screen readers) because there is no room beside Settings and the red Emergency button.
- The slashed-zero request was removed from every number (CSS `font-variant-numeric: tabular-nums` and `font-feature-settings: "tnum" 1` only). DM Mono's own zero is slashed by design and the font has no plain-zero alternate, so the owner keeps DM Mono as it is.
- `/join/ready`: the card faces and their buttons use Nunito Sans (700 on buttons) explicitly; every button wraps its label and grows taller instead of overflowing ("Make it your lock screen" wraps on laptops).
- The `@media print` rules use palette colours: `var(--border)` for the cut line and `var(--muted-foreground)` for the note.
- `docs/DESIGN-LANGUAGE.md` updated for plain zeros.

**Checks:** verified in Chrome at 320, 390 and 1440 wide with the gitignored preview pages (`app/preview-home-tmp`, `app/preview-timeline-tmp`, `app/preview-join-tmp`): no sideways scroll, no console errors, filters and the empty state on a filter with no events, card front and back fonts, button wrapping and print colours.

### Routes built so far

| Route | What | Access |
| --- | --- | --- |
| `/` | Landing page | Public |
| `/signin` | Sign in with Google; `?problem=cancelled`, `?problem=failed`, `?problem=under18` | Public |
| `/privacy`, `/terms`, `/cookies` | Public legal pages | Public |
| `/help` | Emergency help with no account ("someone else", not personalised) | Public |
| `/auth/google` | Starts Google sign-in through Supabase (PKCE) | Public |
| `/auth/callback` | Finishes sign-in, exchanges the code for a session, sends new owners to `/consent` and returning owners to their next unfinished joining step (or `/app`) | Public (from Google) |
| `/auth/signout` | POST: signs out, clears session cookies, redirects to `/signin` | Signed-in owner |
| `/consent` | Consent screen with the shared joining shell; "I agree" writes the consent and goes to `/join/1`. Stays readable after agreeing so Back from step 1 lands here | Signed-in owner (signed-out → `/signin`) |
| `/join` | Picks up at the first needed joining step not done yet, else `/app` | Signed-in owner with consent (otherwise `/signin` or `/consent`) |
| `/join/1` | Joining step 1, Who you are: name, date of birth, sex at birth, Google photo | Signed-in owner with consent |
| `/join/2` | Joining step 2, Your body: height, weight, optional waist in metric or ft/in and lb; BMI and waist-to-height shown by the engine | Signed-in owner with consent |
| `/join/3` | Joining step 3, Emergency essentials: blood group, allergies, medicines, conditions, implants and devices, pregnancy | Signed-in owner with consent |
| `/join/8` | Joining step 8, What a stranger sees: one tick per essential, live card preview; "Make my card" creates the card and goes to `/join/ready` | Signed-in owner with consent |
| `/join/ready` | Your card is ready: the card (turn it over), Print it, Make it your lock screen, Go to Home | Signed-in owner with consent and an active card (otherwise `/join/8`) |
| `/app` | Home dashboard (greeting, quick log, This week, Your record, Emergency; quiet "See your timeline" link on phones) | Signed-in owner with consent (otherwise `/signin` or `/consent`) |
| `/app/timeline` | Timeline: every event from `timeline_events` newest first, grouped by day, with filter pills and the empty state | Signed-in owner with consent |
| `/app/record`, `/app/daily`, `/app/emergency`, `/app/settings` | Record (emergency essentials summary), Daily (empty until phase D), Emergency (local number and call), Settings (account and sign out) | Signed-in owner with consent |
| any other path | Custom 404 page | Public |

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # development server with live reload at http://localhost:3000
```

Production build:

```bash
npm run build
npm run start      # serves on http://localhost:3000
```

### Environment variables

`.env.example` lists the variable **names** only. Copy it to `.env.local` in the project root and fill in your own values:

```bash
cp .env.example .env.local
```

Then open `.env.local` and paste each value from your Supabase project (Project Settings → API):

| Name | Used for | Where to find it |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address of the app (share image and links). Defaults to `http://localhost:3000`; set to `http://localhost:3000` locally | Your own address |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (safe in the browser) | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (publishable) key (safe in the browser; row-level security protects the data) | Supabase → Project Settings → API → anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Used by guest-access routes later; never exposed to the browser or imported into client code | Supabase → Project Settings → API → service_role key |

In Supabase → Authentication → URL Configuration, set the **Site URL** to `http://localhost:3000` for local work and add `http://localhost:3000/auth/callback` (plus the production and preview callback addresses) to the **Redirect URLs**. Google must be enabled as a provider in Supabase → Authentication → Providers, with a Google OAuth client whose authorised redirect URI is the Supabase callback address shown there.

`.env*` files are ignored by git (`.env.example` is the one exception, allowed by `!.env.example`). `.env.local` must never be committed or staged. Never paste keys or tokens into issues, commits or chat. When Supabase variables are missing, the site still builds and the public pages render; sign-in reports "not ready" and `/app`, `/consent` send visitors to `/signin`.

### Apply the database migrations

The migrations live in `db/migrations/` and are applied by hand, **in order** (see [`db/README.md`](./db/README.md) for the full notes):

1. Open the Supabase dashboard for the Pronoia project.
2. Go to **SQL Editor → New query**.
3. Paste the whole contents of `db/migrations/0001_phase_b_identity_record.sql` and press **Run** (skip this if 0001 is already applied).
4. Open **New query** again, paste the whole contents of `db/migrations/0002_phase_b_body_sharing_card.sql` and press **Run**. It needs 0001: it references `profiles`, `timeline_events` and `set_updated_at()` from the first migration.
5. Both files are re-runnable, so applying one again after an edit is safe. 0001 backfills any account that signed in before it ran; 0002 backfills the body and sharing rows for profiles made before it ran.

With the Supabase CLI, `supabase db push`; or with `psql`, `psql "$DATABASE_URL" -f db/migrations/0001_phase_b_identity_record.sql` then `psql "$DATABASE_URL" -f db/migrations/0002_phase_b_body_sharing_card.sql`.

### Tests

- **Vitest** for the engine and rule tables: reference test vectors for every formula, every band edge, and a case with each input missing (added with the engine in phase B/C).
- **Playwright** for the main flows on a phone-sized screen, plus responsive, tap-target, contrast and reduced-motion checks run before each phase is shown.

### Deploying to Vercel

1. Import this repository in Vercel (framework preset: Next.js; build command `npm run build`).
2. Add the environment variable names above in the Vercel project settings (Production and Preview), using the production URL for `NEXT_PUBLIC_SITE_URL`.
3. In Supabase, add the Vercel address to the allowed redirect URLs (Site URL and Redirect URLs).
4. Push to `main`; Vercel builds and deploys. The app uses the free `vercel.app` address.

## Project structure

| Path | Holds |
| --- | --- |
| `app/` | Routes and screens (`page.tsx`, `signin/`, `help/`, `privacy/`, `terms/`, `cookies/`, `app/`, `consent/`, `join/` with steps `1/`, `2/`, `3/`, `8/` and `ready/` plus `actions.ts`, `not-found.tsx`, `auth/google/`, `auth/callback/`, `auth/signout/`) |
| `proxy.ts` | Next.js 16 session keeper: refreshes the Supabase session on every request |
| `components/ui/` | shadcn/ui components and Pronoia's own UI primitives (dock, buttons, input, code entry, urgency badge, score badge, step progress, notice, timer, permission ask, states, tags, tiles, rows, charts, app shell, join shell, consent content and form) |
| `components/app/` | Owner-app pieces (`essentials-summary.tsx`, `timeline.tsx`) |
| `components/home/` | Home dashboard pieces (`dashboard.tsx`, `today.tsx`) |
| `components/join/` | Joining step forms and pieces (`identity-form.tsx`, `body-form.tsx`, `essentials-form.tsx`, `sharing-form.tsx`, `card-ready.tsx`, `join-footer.tsx`, `save-status.tsx`) |
| `components/card/` | Emergency card faces (`card-faces.tsx`), QR code (`qr.tsx`), lock-screen picture (`lock-screen.ts`), brand spark (`spark.tsx`) |
| `components/landing/` | Landing page sections: wordmark, hero, care orbit, statement, services with scenes and phone screens, emergency card, response team, country switcher, promises, header, footer, panels |
| `components/public/` | Public shell, header actions, legal page layout, help flow, sign-out button |
| `content/regions/` | Region packs (emergency numbers, language, units, handover format) |
| `content/medicines/` | The bundled generic medicine names (`generic-names.json`, from the WHO Model List of Essential Medicines and INN) |
| `content/protocols/`, `content/foods/`, `content/library/` | First-aid protocols, food subset and activity values, stored explanations (added with their phases) |
| `engine/` | Every formula, unit conversion and the formula registry (pure TypeScript); `body.ts` holds body-mass index and waist-to-height ratio |
| `rules/` | The rule interpreter and the rule tables as JSON |
| `functions/` | The function layer, one file per function with input schema, output schema and permission |
| `server/` | Route handlers, guest tokens, document builders |
| `workers/` | Camera pulse, PDF text and redaction, message-export parser |
| `offline/` | On-device store and the write queue |
| `db/` | SQL migrations (`migrations/`), policies and seed data for tests; notes in `db/README.md` |
| `tests/` | Reference vectors, rule cases, end-to-end flows |
| `lib/` | Shared helpers and data (`utils.ts`, `regions.ts`, `landing-data.ts`, `consent.ts`, `identity.ts`, `body.ts`, `essentials.ts`, `card.ts`, `joining.ts`, `medicines.ts`, `site.ts`, `home.ts`, `timeline.ts`, `supabase/` config and browser/server clients, `data/profile.ts`, `data/essentials.ts`, `data/card.ts` owner reads) |
| `docs/` | `DESIGN-LANGUAGE.md`, `PHASE-B-DECISIONS.md` |
| `public/` | `logo.svg` |

## The stack

| Layer | Choice | Licence |
| --- | --- | --- |
| App | Next.js (App Router) with React 19 and TypeScript in strict mode | MIT / MIT / Apache-2.0 |
| Styling | Tailwind CSS v4; tokens in `app/globals.css` | MIT |
| Components | shadcn/ui on Base UI, copied into `components/ui/` and themed | MIT / MIT |
| Icons | Lucide, bundled (never loaded at run time) | ISC |
| Fonts | Nunito, Nunito Sans, DM Mono, Unbounded via `next/font`, self-hosted | SIL OFL 1.1 |
| Sign-in and data | Supabase: Postgres, Auth (Google), row-level security, Realtime (`@supabase/supabase-js`, `@supabase/ssr`) | MIT |
| QR codes | `qrcode-generator` | MIT |
| Validation and schemas | Zod (planned) | MIT |
| Server data in screens | TanStack Query (planned) | MIT |
| On-device store | IndexedDB through Dexie; service worker through Serwist (planned) | Apache-2.0 / MIT |
| Maps, places, routing | MapLibre GL JS on OpenStreetMap; Overpass, Nominatim, OSRM (planned) | BSD-3-Clause / open data |
| PDF | pdf.js to read, pdf-lib to write (planned) | Apache-2.0 / MIT |
| Charts | Recharts, through shadcn/ui Chart (planned) | MIT |
| Voice | Browser speech recognition and speech synthesis | built in |
| Email | A transactional email service such as Resend (planned) | — |
| Tests | Vitest (engine, rules) and Playwright (flows, checks) | MIT / Apache-2.0 |
| Hosting | Vercel | — |

## Checks before showing a phase

- 320, 390, 768, 1024, 1440 and 1920 wide in a real browser, with no sideways scroll.
- Tap targets at least 44 by 44 (64 in emergency).
- Keyboard focus visible everywhere, skip link on long pages.
- Reduced motion on and off.
- Worst-case data: a long name, "hydrochlorothiazide", six allergies, every essential "Not answered", Italian and French text, the largest text setting, no signal, location and microphone refused.
- The No slop list, the 17-point polish checklist and the Laws of UX rules.
- No console errors.
- Every text at least 4.5 to 1 against what it sits on.

## Credits

Borrowed libraries, icon sets and fonts, with licences:

- [Next.js](https://nextjs.org/) — MIT.
- [React](https://react.dev/) and React DOM — MIT.
- [Tailwind CSS](https://tailwindcss.com/) and `@tailwindcss/postcss` — MIT.
- [tw-animate-css](https://github.com/Wombosvideo/tw-animate-css) — MIT.
- [shadcn/ui](https://ui.shadcn.com/) — MIT. Its components are copied into `components/ui/` and themed as Pronoia's own; its licence notice is kept.
- [Base UI](https://base-ui.com/) (`@base-ui/react`) — MIT (the accessible primitives under the shadcn/ui components).
- [Lucide](https://lucide.dev/) (`lucide-react`) — ISC (the one icon set).
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase — MIT. It draws the emergency card's QR code in the app (on screen, in print and on the lock-screen picture); nothing is sent to an outside service.
- [input-otp](https://github.com/guilhermerodz/input-otp) — MIT (the six-digit code boxes).
- [clsx](https://github.com/lukeed/clsx) — MIT; [tailwind-merge](https://github.com/dcastil/tailwind-merge) — MIT; [class-variance-authority](https://github.com/joe-bell/cva) — Apache-2.0.
- [Playwright](https://playwright.dev/) — Apache-2.0 (end-to-end checks).
- [TypeScript](https://www.typescriptlang.org/) — Apache-2.0.
- [@supabase/supabase-js](https://github.com/supabase/supabase-js) and [@supabase/ssr](https://github.com/supabase/ssr) — MIT.
- [Zod](https://zod.dev/) — MIT; [TanStack Query](https://tanstack.com/query) — MIT; [Dexie](https://dexie.org/) — Apache-2.0; [Serwist](https://serwist.pages.dev/) — MIT; [MapLibre GL JS](https://maplibre.org/) — BSD-3-Clause; [pdf.js](https://mozilla.github.io/pdf.js/) — Apache-2.0; [pdf-lib](https://pdf-lib.js.org/) — MIT; [Recharts](https://recharts.org/) — MIT; [Vitest](https://vitest.dev/) — MIT.
- Generic medicine names (`content/medicines/generic-names.json`): drawn from the [WHO Model List of Essential Medicines](https://www.who.int/groups/expert-committee-on-selection-and-use-of-essential-medicines/essential-medicines-lists) (23rd list, 2023) and the World Health Organization's International Nonproprietary Names (INN). The list is a small subset, not a complete formulary; any name not on it is kept as typed and marked "Could not be checked against the medicine list".
- Fonts, under the SIL Open Font License 1.1: [Nunito](https://fonts.google.com/specimen/Nunito) and [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans) by Vernon Adams and contributors; [DM Mono](https://fonts.google.com/specimen/DM+Mono) by Colophon Foundry; [Unbounded](https://fonts.google.com/specimen/Unbounded) by Studio Rentafont. Google's sign-in button uses Google's own G mark under Google's branding rules.
- Map data: © OpenStreetMap contributors (ODbL); places by Overpass, geocoding by Nominatim, routing by OSRM.

Ideas taken from open projects, never code (full table in `PRODUCT.md` section 22):

| Project | Made by | Licence | Ideas taken |
| --- | --- | --- | --- |
| FedUni Clinical EMR Simulator | SagarBiswas-MultiHAT | Non-commercial, all rights reserved | Essentials answered as none, listed or not answered; the Glasgow Coma Scale in parts |
| ife hospital WebRTC | Markcus0526 | MIT | None |
| PathLab | mohammadumar-dev | MIT | Tests that cover every band edge and every missing input |
| IMed Helix | NovaCode37 | None stated | None |
| Medical SaaS full-stack boilerplate | frangelbarrera | MIT | A summary fixed at the moment it is sent; limits that never hide emergency help |
| The Averion Labs front end | ayushirathour | MIT | None |
| CareFlow | xinyiklin | All rights reserved | Essentials answered as none, listed or not answered; limits that never hide emergency help |
| jk | hodanesthtmcvns-stack | GPL-3.0 | Breathing counted by tapping; the Glasgow Coma Scale in parts; pretend buttons and a debrief in drills; missed check-ins shown as missed |

- [Laws of UX](https://lawsofux.com/) by Jon Yablonski (CC BY-NC-ND 4.0): the 30 laws were turned into Pronoia's own rules in our own words; nothing from the site is copied.
- The care orbit takes its idea from Model Orbit on affectui.com (MIT); no code from it is used.
- Medical scores and formulas are credited to the papers that first published them (see `PRODUCT.md` section 12): WHO, Mifflin et al., the Compendium of Physical Activities, Levine et al., Nes et al., Wang et al., Teasdale and Jennett, Champion et al., Allgöwer and Burri, Baxter, START, and the Resuscitation guidelines.
