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

What is in place now (phase B1):

- **App Router, server first.** Protected screens under `app/app/` are Server Components. The layout (`app/app/layout.tsx`) checks the session and consent on the server before anything renders, so a signed-out visitor never sees a flash of the app.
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
   - It calls the database function `has_consented()` to decide where to land: returning owners (a consent on record) go to `/app`; everyone else goes to `/consent`.
4. **Consent.** `/consent` is a server-rendered screen in the shared joining shell (`components/ui/join-shell.tsx`). It requires a signed-in user (otherwise `/signin`) and skips ahead to `/app` if consent already exists. Pressing **I agree** runs the Server Action `agreeToConsent`, which inserts one `consents` row (kind `account_and_privacy`, wording version from `lib/consent.ts`, region from the profile's home country). A trigger writes the matching `timeline_events` row in the same transaction. Then the owner lands on `/app`.
5. **Every request afterwards.** `proxy.ts` refreshes the session. `/app/*` re-checks the session and consent on the server: no session → `/signin`, no consent → `/consent`. If Supabase is not configured at all, `/app` and `/consent` redirect to `/signin`.
6. **Sign out.** The sign-out button posts to `/auth/signout`, which calls `supabase.auth.signOut()` (clearing the session cookies) and redirects to `/signin` with status 303.

Google is only asked for name, email and photo. Nothing from the health record is sent to Google.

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
| **B** | Sign-in, consent, profile steps 1, 2, 3 and 8, dashboard, timeline | T1 | In progress (B1 done: sign-in, database, protected app, consent) |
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

### Routes built so far

| Route | What | Access |
| --- | --- | --- |
| `/` | Landing page | Public |
| `/signin` | Sign in with Google; `?problem=cancelled`, `?problem=failed`, `?problem=under18` | Public |
| `/privacy`, `/terms`, `/cookies` | Public legal pages | Public |
| `/help` | Emergency help with no account ("someone else", not personalised) | Public |
| `/auth/google` | Starts Google sign-in through Supabase (PKCE) | Public |
| `/auth/callback` | Finishes sign-in, exchanges the code for a session, sends new owners to `/consent` and returning owners to `/app` | Public (from Google) |
| `/auth/signout` | POST: signs out, clears session cookies, redirects to `/signin` | Signed-in owner |
| `/consent` | Consent screen with the shared joining shell; "I agree" writes the consent and goes to `/app` | Signed-in owner without consent (signed-out → `/signin`, already consented → `/app`) |
| `/app` | Owner app shell (Home: greeting, essentials summary); `/app/record`, `/app/daily`, `/app/emergency`, `/app/settings`, `/app/timeline` | Signed-in owner with consent (otherwise `/signin` or `/consent`) |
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

### Apply the database migration

The migration lives in `db/migrations/` and is applied by hand (see [`db/README.md`](./db/README.md) for the full notes):

1. Open the Supabase dashboard for the Pronoia project.
2. Go to **SQL Editor → New query**.
3. Paste the whole contents of `db/migrations/0001_phase_b_identity_record.sql` and press **Run**.
4. The file is re-runnable, so applying it again after an edit is safe. It also backfills any account that signed in before it ran.

With the Supabase CLI, `supabase db push`; or with `psql`, `psql "$DATABASE_URL" -f db/migrations/0001_phase_b_identity_record.sql`.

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
| `app/` | Routes and screens (`page.tsx`, `signin/`, `help/`, `privacy/`, `terms/`, `cookies/`, `app/`, `consent/`, `not-found.tsx`, `auth/google/`, `auth/callback/`, `auth/signout/`) |
| `proxy.ts` | Next.js 16 session keeper: refreshes the Supabase session on every request |
| `components/ui/` | shadcn/ui components and Pronoia's own UI primitives (dock, buttons, input, code entry, urgency badge, score badge, step progress, notice, timer, permission ask, states, tags, tiles, rows, charts, app shell, join shell, consent content and form) |
| `components/app/` | Owner-app pieces (`essentials-summary.tsx`) |
| `components/landing/` | Landing page sections: wordmark, hero, care orbit, statement, services with scenes and phone screens, emergency card, response team, country switcher, promises, header, footer, panels |
| `components/public/` | Public shell, header actions, legal page layout, help flow, sign-out button |
| `content/regions/` | Region packs (emergency numbers, language, units, handover format) |
| `content/protocols/`, `content/foods/`, `content/library/` | First-aid protocols, food subset and activity values, stored explanations (added with their phases) |
| `engine/` | Every formula, unit conversion and the formula registry (pure TypeScript) |
| `rules/` | The rule interpreter and the rule tables as JSON |
| `functions/` | The function layer, one file per function with input schema, output schema and permission |
| `server/` | Route handlers, guest tokens, document builders |
| `workers/` | Camera pulse, PDF text and redaction, message-export parser |
| `offline/` | On-device store and the write queue |
| `db/` | SQL migrations (`migrations/`), policies and seed data for tests; notes in `db/README.md` |
| `tests/` | Reference vectors, rule cases, end-to-end flows |
| `lib/` | Shared helpers and data (`utils.ts`, `regions.ts`, `landing-data.ts`, `consent.ts`, `supabase/` config and browser/server clients, `data/profile.ts` owner reads) |
| `docs/` | `DESIGN-LANGUAGE.md` |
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
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase — MIT.
- [input-otp](https://github.com/guilhermerodz/input-otp) — MIT (the six-digit code boxes).
- [clsx](https://github.com/lukeed/clsx) — MIT; [tailwind-merge](https://github.com/dcastil/tailwind-merge) — MIT; [class-variance-authority](https://github.com/joe-bell/cva) — Apache-2.0.
- [Playwright](https://playwright.dev/) — Apache-2.0 (end-to-end checks).
- [TypeScript](https://www.typescriptlang.org/) — Apache-2.0.
- [@supabase/supabase-js](https://github.com/supabase/supabase-js) and [@supabase/ssr](https://github.com/supabase/ssr) — MIT.
- [Zod](https://zod.dev/) — MIT; [TanStack Query](https://tanstack.com/query) — MIT; [Dexie](https://dexie.org/) — Apache-2.0; [Serwist](https://serwist.pages.dev/) — MIT; [MapLibre GL JS](https://maplibre.org/) — BSD-3-Clause; [pdf.js](https://mozilla.github.io/pdf.js/) — Apache-2.0; [pdf-lib](https://pdf-lib.js.org/) — MIT; [Recharts](https://recharts.org/) — MIT; [Vitest](https://vitest.dev/) — MIT.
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
