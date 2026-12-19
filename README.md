# Pronoia

**Health with foresight.**

Pronoia is a health companion that keeps your medical record, tracks your day, and takes charge in an emergency, wherever in the world you are.

It is a phone-first installable web app: **Record** is what is known in advance, **Daily** is foresight practised a little every day, and **Emergency** is foresight paying off. It makes no calls to an AI model and uses no paid services. Every triage decision, score, first-aid step and wording comes from fixed, reviewable rules and pure TypeScript, so the same input always produces the same answer and every decision can be traced back to the rule that made it.

**Live:** https://pronoia-app.vercel.app

---

## The problem

Someone collapses at a bus stop. A stranger wants to help but does not know their blood group, their allergies, their medicines, or whether they are pregnant. A paramedic arrives and asks the same six questions to a person who cannot answer. The answers exist, scattered across a hospital file nobody carries, a fitness app that knows nothing medical, and a memory that is unavailable at the one moment it matters.

Pronoia closes that gap end to end:

| Moment | Without Pronoia | With Pronoia |
| --- | --- | --- |
| A stranger finds someone unwell | Guesses, or does nothing | Scans the emergency card and sees only what the owner chose to show, with big-button questions, guided first aid and the local emergency number |
| A paramedic needs the record | Waits for a family member or a file | Gets a 3+3 code from the owner's phone or response team, opens the full record, a self-writing handover and clinical calculators |
| The owner is alone and scared | Searches the internet | One red button: fixed red-flag rules set the urgency, guide the steps, call the right local number and brief the people coming |
| The owner sees a doctor | Repeats their history from memory | Sends a summary fixed at the moment it is sent, with a code the doctor must enter |
| Every day in between | Nothing joins up | Logs feed the record and the timeline; the record personalises the emergency guidance |

Only the owner has an account. Everyone else, the bystander, the responder, the doctor and the response team, opens a web page from a scan or a link, with nothing to install.

---

## Screenshots

| Home (phone) | Emergency (phone) |
| --- | --- |
| ![Home on a phone](public/screenshots/home-narrow.png) | ![Emergency on a phone](public/screenshots/emergency-narrow.png) |

| Home (desktop) | Emergency (desktop) |
| --- | --- |
| ![Home on desktop](public/screenshots/home-wide.png) | ![Emergency on desktop](public/screenshots/emergency-wide.png) |

---

## The three services and the five views

| Service | What it is for | What sits under it |
| --- | --- | --- |
| **Record** | Who you are, medically | Medical profile · Labs and biological age · Timeline · Emergency card · Mail my doc |
| **Daily** | What you do each day | Quick log · Activity · Meals · Custom foods |
| **Emergency** | When something goes wrong | Tell what happened · Guided first aid · Call · Map · My response team · Handover · Recovery |

| View | Who | Opens with | Shows |
| --- | --- | --- | --- |
| **Owner app** | The owner | Google sign-in | Everything: Home, Record, Daily, Emergency, Settings |
| **Bystander** | A stranger helping | A scan of the emergency card | First aid, the local number, and the essentials the owner chose, or a code box when the card is protected |
| **Responder** | A paramedic or medic | The card or incident link, then a 3+3 code | The incident first; after the code, the full record, handover and clinical calculators |
| **Doctor** | The owner's doctor | A link plus a code the owner gives them | The summary the owner chose to send |
| **Response team** | Family, friends, the owner's doctor | The link in an alert | Live location and status only, and the code for the paramedic |

---

## How it works, end to end

Every activity below is a complete path through the system. Each chart shows the whole journey from the first tap to the result.

### 1. The system at a glance

```mermaid
flowchart LR
  subgraph Client["Phone or laptop browser (installable PWA)"]
    UI["Screens: app/ and components/ui/"]
    OFF["Offline cache: service worker v5 + /offline page"]
    FB["Feedback: haptics and soft sound"]
  end

  subgraph Next["Next.js on Vercel"]
    PROXY["proxy.ts: single session refresh point"]
    SRV["Server Components + Server Actions"]
    ENG["Engine: pure TypeScript rules and maths"]
  end

  subgraph Supabase["Supabase"]
    AUTH["Auth: Google sign-in, PKCE, HTTP-only cookies"]
    DB["Postgres with forced row-level security"]
  end

  MAP["OpenStreetMap: Nominatim, Overpass, OSRM"]

  UI --> PROXY
  PROXY --> SRV
  SRV --> ENG
  SRV --> DB
  SRV --> AUTH
  SRV --> MAP
  UI --> OFF
  UI --> FB
```

- **Next.js App Router, server first.** Protected screens under `app/app/` and joining under `app/join/` are Server Components whose layouts check the session and consent before anything renders.
- **One refresh point.** `proxy.ts` (the Next.js 16 replacement for middleware) refreshes the Supabase session on page requests. The server client never rotates tokens itself, so a stale cookie cannot sign the owner out.
- **Supabase** holds Postgres with row-level security on every table, forced so even the table owner is subject to it. Google is the only sign-in provider.
- **The engine** imports nothing outside itself: no network, database, clock or randomness.

### 2. Sign in, consent, and joining

```mermaid
flowchart TD
  A["Open /signin"] --> B["Continue with Google"]
  B --> C["/auth/google starts PKCE flow"]
  C --> D["Google account chosen"]
  D --> E["/auth/callback exchanges code for session"]
  E --> F{"Consent on record?"}
  F -- "No" --> G["/consent: read and agree"]
  G --> H["/join/1 Who you are"]
  F -- "Yes" --> I{"First needed step undone?"}
  I -- "Yes" --> J["Resume at that step"]
  I -- "No" --> K["/app Home"]
  H --> L["/join/2 Your body"]
  L --> M["/join/3 Emergency essentials"]
  M --> N["/join/8 What a stranger sees"]
  N --> O["/join/ready: the card is ready"]
  O --> K
```

1. **Start.** The teal dock button on `/signin` links to `/auth/google`, which begins the Google OAuth flow with PKCE and `prompt=select_account`. If Supabase is not configured or the request fails, the visitor returns to `/signin` with a clear problem state.
2. **Callback.** `app/auth/callback/route.ts` trades the authorisation code for a session in secure HTTP-only cookies. A database trigger has already created the `identities` row, the random `person_id` link and an empty `profiles` row for a brand-new account.
3. **Landing.** `has_consented()` decides between `/consent` and the next unfinished joining step (`resumePath()` in `lib/joining.ts`), or `/app` once steps 1, 2, 3 and 8 are done.
4. **Joining.** Four needed steps, saved as you go through Server Actions, with steps 4 to 7 (history, lifestyle, people, wishes) left for later in Record. Step 2 shows body-mass index and waist-to-height from the engine; step 3 suggests and checks medicine names against a bundled list of 98 generic names from the WHO Model List of Essential Medicines and INN; step 8 is one tick per essential with a live card preview.
5. **The card is ready.** `/join/ready` shows the finished card (tap to turn it over), **Print it**, **Make it your lock screen** (a 1170 × 2532 PNG drawn in the browser, nothing uploaded) and **Go to Home**.
6. **Every request afterwards.** `proxy.ts` refreshes the session. `/app/*` and `/join/*` re-check session and consent on the server: no session goes to `/signin`, no consent goes to `/consent`.
7. **Stay signed in.** With the setting on, auth cookies live for 30 days; with it off they are session cookies. The browser client refreshes in a single flight; the server client has `autoRefreshToken: false` so the proxy is the only place a refresh token is rotated.

### 3. Record, the emergency card, and its QR code

```mermaid
flowchart LR
  A["Record answers"] --> B["lib/card.ts builds the card front"]
  B --> C["Sharing ticks: one per essential"]
  C --> D["Card on screen, in print, on lock screen"]
  C --> E["QR code drawn with qrcode-generator"]
  E --> F["Scan opens /c/token"]
  F --> G{"Card visibility"}
  G -- "Protected (default)" --> H["First aid, local number, code box"]
  G -- "Public" --> I["Essentials the owner ticked"]
  D --> J["Rotate or revoke: old printouts stop opening anything"]
```

- **One source of truth.** `lib/card.ts` turns the owner's answers into every line of the card front: blood group as the one large item, then one line per ticked essential, and "not answered" for anything ticked but skipped, never a blank.
- **Drawn in the app.** The QR code is generated by `qrcode-generator` on the device, for the screen, the wallet print-out and the lock-screen picture. Nothing is sent to an outside service.
- **Rotate or revoke.** Rotating issues a new token and every old printout stops opening anything; revoking closes the card. `components/card/card-editor.tsx` edits what shows on the card at any time.

### 4. Daily logging, the timeline, and the record

```mermaid
flowchart TD
  A["Quick log: typed or spoken words"] --> B["engine/quick-log.ts reads fixed patterns"]
  B --> C["Activity, meal, or measure saved"]
  D["Activity form"] --> C
  E["Meal form, list or custom food"] --> C
  C --> F["Postgres trigger writes timeline_events in the same transaction"]
  F --> G["/app/timeline: grouped by day, filters, seen marks"]
  F --> H["Record and scores update"]
  G --> I["Row links to the screen that owns it"]
```

- **Quick log** reads typed or spoken words with fixed rules (no model) and turns them into an activity, meal or reading.
- **Daily** has three tabs on phones (Quick log, Activity, Meals) and stacks them on larger screens. Meals come from a bundled food list or the owner's own custom foods, each with its calories.
- **One timeline.** Every save, scan, incident, lab report and card change is a row in `timeline_events`, written by a trigger in the same transaction as the change. The timeline maps each row to screen wording (`lib/timeline.ts`), groups by the owner's own day, offers filters, and shows unread marks with a "Mark as seen" action.
- **The record** shows the full profile by section with edit screens, and the mail-doc and labs sections described below.

### 5. Emergency, from the owner's side

```mermaid
flowchart TD
  A["Red Emergency button, on every screen"] --> B["Immersive emergency flow, no chrome, 64px targets"]
  B --> C["Tell what happened: fixed questions"]
  C --> D["engine/emergency.ts + red-flag rules set urgency"]
  D --> E{"Urgent or Dire?"}
  E -- "Yes" --> F["Call screen: local number one tap away, care clock runs"]
  E -- "No" --> G["Guided first-aid steps"]
  F --> G
  G --> H["Personalised from the Record: allergy removes aspirin, blood thinner adds a bleeding warning"]
  H --> I["Paramedic 3+3 code card"]
  I --> J["Response team alerted with live status"]
  J --> K["Responder opens /r or the card and enters the code"]
  K --> L["Handover written for them"]
  L --> M["Recovery check-ins"]
```

- **One red button** sits in the top bar of every app screen and in the bottom navigation.
- **Urgency only goes up automatically.** Only the person using the app can lower a level, and that is logged. Unknown is never treated as safe. No rule means no advice: the app shows local numbers and the map, never improvisation.
- **Personalisation from the Record.** Fixed rules change the protocol: an aspirin allergy removes aspirin from the steps, a blood thinner adds a bleeding warning, pregnancy changes what is offered.
- **First aid one step at a time**, with a breathing counter, a compression beat, a crisis screen, a "now" check and a map card for the nearest appropriate place.
- **Practise a drill** runs the same flow as a rehearsal, with pretend call, text and share buttons and a debrief at the end.
- **The paramedic code** is a six-digit code shown as 3+3, made for each emergency when it reaches Urgent or Dire. It expires after 30 minutes, works once, locks after five wrong tries, and is scoped to that card's token. Only a salted hash is stored.

### 6. Bystander, the stranger who scans the card

```mermaid
flowchart TD
  A["Scan the QR code or open the card link"] --> B["/c/token: get_public_card"]
  B --> C["First aid and the local emergency number always show"]
  C --> D{"What the owner shared"}
  D -- "Protected card (default)" --> E["Code box: only a paramedic code opens the record"]
  D -- "Ticked essentials" --> F["Blood group, allergies, medicines, conditions, devices, pregnancy"]
  F --> G["Big-button questions: Are they awake? Are they breathing?"]
  E --> G
  G --> H["First-aid steps chosen by fixed rules"]
  H --> I["One-tap call to the local number"]
  I --> J["Every view written to the owner's access log"]
```

- **The stranger never needs an account.** The page is built for a frightened person holding a phone: large type, one question at a time, one action per screen.
- **Protected by default.** The card starts protected. A stranger sees first aid, the local number and a code box; the essentials only appear if the owner ticked them to show, and a paramedic code opens the record.
- **Rate limited.** Card views are capped at 60 per 10 minutes per card so a token cannot be hammered.

### 7. Responder, the paramedic unlock

```mermaid
sequenceDiagram
  participant P as Paramedic phone
  participant S as Pronoia server
  participant D as Postgres
  participant O as Owner access log
  P->>S: Enter 3+3 code for this card
  S->>D: redeem_responder_code(token, code)
  D-->>S: valid, not expired, not locked, attempts under 5
  S->>D: Mark code used, load record for this owner
  S->>O: Write responder view event
  S-->>P: Incident, full record, handover, calculators
```

- **Scoped and short-lived.** The code belongs to one card token, lasts 30 minutes, works once, and locks after five wrong tries. Attempts are counted per owner, so a code cannot be brute-forced across cards.
- **What opens:** the incident first, then the full record, a SAMPLE history filled from the record as the paramedic reads it, the handover in the country's format, and the clinical calculators (Glasgow Coma Scale, Revised Trauma Score, shock index, Parkland formula, START triage).
- **Every unlock is logged** in the owner's access log, which cannot be edited.

### 8. Response team

```mermaid
flowchart LR
  A["Owner adds a contact"] --> B["Team invite link"]
  B --> C["/team/token: get_team_invite"]
  C --> D{"Contact confirms?"}
  D -- "Yes" --> E["respond_to_team_invite: on the team"]
  D -- "Remove me" --> F["Removed, never alerted"]
  E --> G["Emergency starts: alert with link"]
  G --> H["/t/token: live status and map"]
  H --> I["Shows the 3+3 code to read out to the paramedic"]
```

- **Confirmed only.** A contact is on the response team only after they confirm the invite themselves. Unconfirmed contacts are never alerted.
- **Least information.** The team sees live location, status in words, last updated, and the code for the paramedic. Nothing else from the record.
- **Rate limited.** Team responses are capped at 10 per 10 minutes per invite.

### 9. Doctor link and Mail my doc

```mermaid
flowchart TD
  A["Owner chooses what to send"] --> B["/app/record/mail: summary fixed at send time"]
  B --> C["engine/mail.ts + engine/handover.ts build the document"]
  C --> D["/doctor/request or a shared link"]
  D --> E["Doctor enters the code the owner gives them"]
  E --> F["redeem_doctor_code"]
  F --> G["/doctor/token: the summary only, with download"]
  G --> H["View written to the access log"]
```

- **Fixed at send time.** The summary is built when the owner sends it, so what the doctor reads is exactly what the owner approved.
- **A code the owner hands over.** The doctor needs the link and the code, and only sees the summary the owner chose to send.
- **Rate limited.** Doctor requests are capped at 5 per hour per owner.

### 10. Labs and biological age

```mermaid
flowchart LR
  A["Owner enters lab values in their own unit"] --> B["Canonical unit conversion"]
  B --> C["lab_results table: 20 marker and unit pairs"]
  C --> D["Trigger writes lab_report to the timeline"]
  C --> E["engine/labs.ts: PhenoAge, waterfall, risk-equivalent years"]
  E --> F{"Critical value rule?"}
  F -- "Yes" --> G["Hide biological age, send to a clinician"]
  F -- "No" --> H["Score with its range shown"]
```

- **Typed values, not scanned files.** The owner enters results; the app converts from the unit they use to the canonical unit and back for display.
- **Biological age** follows PhenoAge (Levine et al., 2018) from nine blood markers and age, with an exact waterfall decomposition and a range, never a single false-precision number.
- **Critical values** hide the biological age and point to a clinician.
- **Every change is on the timeline** as a lab report.

### 11. Privacy and access control

```mermaid
flowchart TD
  subgraph Public["Anyone, signed out"]
    L["Landing, legal pages, /help, /calculators"]
    CARD["get_public_card: protected card only"]
  end
  subgraph Guest["Guest with a token"]
    R["redeem_responder_code: one card, 30 min, single use"]
    T["get_team_invite / get_team_card: confirmed team only"]
    DR["redeem_doctor_code: one summary"]
    REQ["request_record: 5 per hour"]
  end
  subgraph Owner["Signed-in owner"]
    OWN["Own rows only: owner_id = current_person_id()"]
  end
  DB[("Postgres: RLS enabled and forced on every table; anon has no table grants")]
  LOG["access_log and security_events: append-only"]

  CARD --> DB
  R --> DB
  T --> DB
  DR --> DB
  REQ --> DB
  OWN --> DB
  CARD --> LOG
  R --> LOG
  T --> LOG
  DR --> LOG
```

- **Row-level security on every table, forced.** `anon` has no table privileges at all. The only guest access is through named security-definer functions with `search_path = ''`, each with its own rate limit and its own access-log entry.
- **Identity is kept apart from health data.** `identities` (name, email, photo, exact date of birth) sits in a locked part of the database. Every health table carries only a random `person_id`, and `identity_links` is the only place the two meet, read only through `current_person_id()`.
- **Field encryption.** Sensitive record fields are sealed with AES-256-GCM (SEC4); the key lives only in the server environment (`PRONOIA_FIELD_KEY`), never in the browser.
- **Two-step verification** adds a Pronoia-owned second key: an authenticator app (TOTP), recovery codes, and a 72-hour reset wait. Sharing, mailing and exporting are locked until it is on. It is never asked for on the red button, first-aid steps, local numbers or the emergency card.
- **Idle lock** with a PBKDF2 PIN, and a security activity page that reads the append-only `security_events` trail.
- **Headers.** Content-Security-Policy, HSTS and the rest are set in `lib/security-headers.ts` and applied in `next.config.ts` and `proxy.ts`. Private pages send `no-store` and `noindex`.
- **Preview pages** used during design return 404 in production.
- **Nothing is sold, tracked or advertised.** Only essential cookies.

---

## Inside the build

<details>
<summary><strong>Owner app screens</strong></summary>

- **Home** (`/app`): greeting, quick log, this week's numbers, your record, emergency. Three layers of hierarchy: action, status, context.
- **Record** (`/app/record`): profile sections with edit screens, handover, labs, mail my doc, profile photo.
- **Daily** (`/app/daily`): Quick log, Activity, Meals; custom foods with calories.
- **Emergency** (`/app/emergency`): the full guided flow, practice drills, paramedic code, first-aid guides.
- **Guides** (`/app/guides`): first-aid guides and how-to guides, with "show me how" steps.
- **Card** (`/app/card`, `/app/card/print`): the emergency card, editor, print view.
- **Timeline** (`/app/timeline`): every event, grouped by day, with filters and seen marks.
- **Settings** (`/app/settings`): account, region, daily, emergency, privacy, voice, security (two-step, idle lock, activity), about, install app.
- **App shell**: bottom navigation (Home, Record, Daily, Emergency, More) with a More sheet (Timeline, Guides, My card, Settings, Sign out); a Settings gear on every screen; a collapsible left rail on laptops; the red Emergency button always reachable; a slim offline band.
</details>

<details>
<summary><strong>Guest views</strong></summary>

- **Bystander** (`/c/[token]`): first aid, local number, code box, or the essentials the owner ticked, with big-button questions.
- **Responder** (`/responder`): code entry, then the incident, full record, handover and calculators.
- **Response team** (`/team/[token]`): invite confirmation, live status, map, paramedic code.
- **Doctor** (`/doctor/[token]`, `/doctor/request`): code entry and the summary the owner sent.
- **Public**: landing page (`/`), `/signin`, `/privacy`, `/terms`, `/cookies`, `/help` (emergency help with no account), `/calculators` (clinical calculators without an account), `/offline`, custom 404.
</details>

<details>
<summary><strong>The engine (pure TypeScript, no I/O)</strong></summary>

| Module | What it does |
| --- | --- |
| `engine/emergency.ts` | Red-flag rules, urgency, questions, escalation, personalisation |
| `engine/first-aid.ts` | First-aid protocol steps and selection |
| `engine/wording.ts` | Plain-language output, tailored to "Me" or "someone else" |
| `engine/breathing.ts` | Breathing counter logic |
| `engine/calculators.ts` | Glasgow Coma Scale, Revised Trauma Score, shock index, Parkland, START |
| `engine/practice.ts` | Drill flow and debrief |
| `engine/responder.ts` | Responder handover and SAMPLE history |
| `engine/quick-log.ts` | Fixed-pattern reader for typed or spoken daily logs |
| `engine/handover.ts` | Handover in the country's format |
| `engine/doctor.ts` | Doctor summary rules |
| `engine/labs.ts` | PhenoAge, unit conversion, waterfall, risk-equivalent years |
| `engine/body.ts` | Body-mass index, waist-to-height ratio |
| `engine/mail.ts` | The Mail my doc document |

Every formula returns the same shape: value and unit, standard uncertainty, inputs used, formula id and version, source, and flags. Missing input gives "not enough data", never a default or zero. An input outside the valid range gives a flag and a reason, not a number.
</details>

<details>
<summary><strong>Database (21 migrations, all additive and re-runnable)</strong></summary>

| Migrations | Adds |
| --- | --- |
| 0001–0002 | Identity, profiles, essentials, consent, timeline; body metrics, sharing choices, emergency cards |
| 0003–0006 | Public card function, settings, daily logs, privacy and contacts |
| 0007–0009 | Security settings, recovery codes, security events; custom foods; drill and timeline detail |
| 0010–0012 | Responder codes scoped to the card token; contacts repair; daily-to-timeline triggers |
| 0013–0015 | Card access control (protected by default, team invites, `get_team_card`); hardening (forced RLS, default privileges, `search_path`, throttles); doctor links and requests |
| 0016–0018 | Daily timeline repair; complete timeline triggers (card views, responder, doctor, consent, card made or replaced, emergency check); seen marks and RPCs |
| 0019–0021 | Rate limits; profile photo on responder and doctor payloads; `lab_results` with marker and unit checks and its timeline trigger |

The full notes and how to apply a migration live in [`db/README.md`](./db/README.md). `db/security_audit.sql` checks every policy, grant and function; every check passes.
</details>

<details>
<summary><strong>PWA and offline</strong></summary>

- `public/manifest.webmanifest`: app id, icons, screenshots and shortcuts (Emergency, Daily).
- `public/sw.js` (v5): precaches the shell, the offline page and icons; serves a friendly offline page when the network is gone.
- First-aid steps, the emergency card and local numbers stay reachable with no signal.
- Logs made offline queue and sync when the connection returns, with device-made identifiers so a retry stores once.
</details>

<details>
<summary><strong>Design system and motion</strong></summary>

- Eight palette colours plus `--emergency`, tints mixed from them, no black.
- Fonts: Nunito 800 headings, Nunito Sans body, DM Mono numbers, Unbounded wordmark, self-hosted.
- Type from an 18px base; tap targets at least 44px (64px in emergency); every text at least 4.5 to 1 against what it sits on.
- Motion is purposeful and short: a 180ms fade and rise between app sections (`components/ui/page-motion.tsx`), off and fully visible under reduced motion; haptics and soft sound through `lib/feedback.ts`; save feedback, loading skeletons, and immediate press states.
- Interaction rules: one primary action per screen, clear hierarchy, recognition over recall, progressive disclosure, visible focus everywhere, no sideways scroll from 320 to 1440 wide.
- Full notes in [`docs/DESIGN-LANGUAGE.md`](./docs/DESIGN-LANGUAGE.md) and [`docs/PHASE-B-DECISIONS.md`](./docs/PHASE-B-DECISIONS.md).
</details>

---

## Engineering decisions

- **Rules, not a model, decide urgency.** A model can hallucinate a triage category; a fixed rule table cannot. The engine is deterministic, reviewable and versioned, and an incident stores the versions it ran under so it can be replayed exactly.
- **Unknown is never treated as safe.** Urgency levels only go up automatically; only the person using the app can lower one, and that is logged.
- **The database is the security boundary.** Row-level security is enabled and forced on every table, `anon` holds no grants, and the only guest entry points are named security-definer functions with empty `search_path`, each scoped to one token, rate limited and logged.
- **Identity and health data never share a table.** Health rows carry only a random `person_id`; the link to the sign-in account is read through one function.
- **Sensitive fields are encrypted at rest** with AES-256-GCM, keyed from a server-only environment variable.
- **One refresh point for sessions.** The server client never rotates tokens; the proxy does, in a single flight, so staying signed in works for 30 days without random sign-outs.
- **Triggers keep the timeline honest.** Every change writes its timeline row in the same transaction, so there is no path that changes data without a trace.
- **Writes are idempotent** through device-made identifiers, so offline retries are safe.
- **Least privilege for every guest.** A bystander sees first aid; a responder needs a single-use, 30-minute, five-try code scoped to one card; a doctor needs a code the owner hands over; a team member must confirm the invite first.
- **No AI calls, no paid services.** The whole product runs on deterministic TypeScript and free infrastructure.

---

## Languages

Pronoia is written in a deliberately small, sharp set of languages, each doing one job:

- **TypeScript** — the whole engine and application: strict mode, pure functions, typed inputs and outputs, and every formula returning the same result shape.
- **TSX / JSX** — the React 19 components and Server Components that render every screen for the owner and the four guest views.
- **SQL (PostgreSQL and PL/pgSQL)** — 21 migrations of tables, policies, triggers and security-definer functions: the row-level security boundary, the append-only audit logs and the timeline triggers.
- **CSS** — the Tailwind CSS v4 design system in `app/globals.css`: eight palette colours plus emergency, print styles for the wallet card, reduced-motion rules, and page motion.
- **JavaScript** — the service worker (`public/sw.js`) that precaches the shell and serves the offline page, plus small inline bootstraps such as turning on motion before first paint.
- **JSON** — region packs (emergency numbers, units, handover format) and the bundled generic medicine list.
- **Mermaid** — the flowcharts, flow maps and sequence diagrams in this README that map every end-to-end activity.

---

## Tests and verification

- **158 automated tests, all passing** (`npm test`): Node's built-in test runner over compiled TypeScript test files, covering the emergency rules, first aid, breathing, calculators, practice, responder, quick-log, handover, doctor, labs, body, mail, daily, settings, places, contacts, privacy, security, session, guides, timeline summary, regions, unread marks, profile photo, offline queue and field encryption.
- **Strict type check** (`npx tsc --noEmit`): clean.
- **Security audit** (`db/security_audit.sql`): every policy, grant and function check passes.
- **Browser checks**: 320, 390, 768, 1024, 1440 and 1920 wide, worst-case data (long names, six allergies, every essential "Not answered", location and microphone refused), reduced motion on and off, no console errors.

---

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm run start
```

### Environment variables

`.env.example` lists the variable names only. Copy it to `.env.local` and fill in your own values:

```bash
cp .env.example .env.local
```

| Name | Used for | Where to find it |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address of the app (links, share image) | Your own address |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (safe in the browser) | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (publishable) key (safe in the browser; row-level security protects the data) | Supabase → Project Settings → API |
| `PRONOIA_FIELD_KEY` | Server only: AES-256-GCM key for field encryption | Your own 32-byte key, base64 |

In Supabase → Authentication → URL Configuration, set the **Site URL** and add `/auth/callback` (local, production and preview) to the **Redirect URLs**. Enable Google as a provider under Authentication → Providers.

### Apply the database migrations

The migrations live in `db/migrations/` and are applied by hand, **in order**, in the Supabase SQL Editor: paste the whole file and press **Run**. Each file is re-runnable, so applying one again is safe. Start at `0001_phase_b_identity_record.sql` and finish at `0021_phase_c_lab_results.sql`. Full notes are in [`db/README.md`](./db/README.md).

### Deploy to Vercel

1. Import the repository in Vercel (framework preset: Next.js, build command `npm run build`).
2. Add the environment variables above in the Vercel project settings.
3. Add the Vercel address to Supabase's Site URL and Redirect URLs.
4. Push to `main`; Vercel builds and deploys.

---

## Project structure

| Path | Holds |
| --- | --- |
| `app/` | Routes: landing, sign-in, legal, help, calculators, consent, join, the owner app under `app/app/`, and the guest views (`c/`, `responder/`, `team/`, `doctor/`) |
| `proxy.ts` | Next.js 16 session keeper and single refresh point |
| `components/` | `ui/` primitives and shells, `app/` owner screens, `home/`, `join/`, `card/`, `emergency/`, `settings/`, `guides/`, `doctor/`, `responder/`, `install/`, `landing/`, `public/` |
| `engine/` | Every formula and fixed rule, pure TypeScript |
| `lib/` | Shared helpers: card, joining, essentials, body, regions, medicines, timeline, daily, settings, session, security, feedback, crypto, places, supabase clients, data readers |
| `db/` | 21 SQL migrations, `security_audit.sql`, notes in `db/README.md` |
| `content/` | Region packs and the generic medicine list |
| `public/` | Manifest, service worker, icons, logo, screenshots, robots.txt |
| `docs/` | Design language and phase decisions |

---

## References

Only the tools and data this project runs on:

- **Libraries:** [Next.js](https://nextjs.org/) (MIT), [React](https://react.dev/) and React DOM (MIT), [Tailwind CSS](https://tailwindcss.com/) and `@tailwindcss/postcss` (MIT), tw-animate-css (MIT), [shadcn/ui](https://ui.shadcn.com/) (MIT), [Base UI](https://base-ui.com/) (MIT), [Lucide](https://lucide.dev/) (ISC), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), input-otp (MIT), clsx (MIT), tailwind-merge (MIT), class-variance-authority (Apache-2.0), TypeScript (Apache-2.0), [@supabase/supabase-js](https://github.com/supabase/supabase-js) and [@supabase/ssr](https://github.com/supabase/ssr) (MIT).
- **Fonts** under the SIL Open Font License 1.1: [Nunito](https://fonts.google.com/specimen/Nunito), [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans), [DM Mono](https://fonts.google.com/specimen/DM+Mono), [Unbounded](https://fonts.google.com/specimen/Unbounded). Google's sign-in button uses Google's own G mark under Google's branding rules.
- **Data and services:** Map data © OpenStreetMap contributors (ODbL); places by Overpass, geocoding by Nominatim, routing by OSRM. Generic medicine names from the [WHO Model List of Essential Medicines](https://www.who.int/groups/expert-committee-on-selection-and-use-of-essential-medicines/essential-medicines-lists) (23rd list, 2023) and the WHO International Nonproprietary Names.
- **Clinical formulas** follow their published sources: PhenoAge (Levine et al., 2018), body-mass index and waist-to-height ratio (WHO, Ashwell et al.), resting energy (Mifflin-St Jeor), activity energy (Compendium of Physical Activities), weekly activity (WHO 2020), Glasgow Coma Scale (Teasdale and Jennett), Revised Trauma Score (Champion et al.), shock index (Allgöwer and Burri), Parkland formula (Baxter), START triage, and resuscitation guidelines.

---

## Built with Fireworks Nexus

Pronoia was built during the Fireworks Ultra-fast Buildathon (14–20 December 2026) using **Fireworks Nexus** with Nexus Auto and the OpenCode coding agent. Nexus wrote the product code across every phase: the engine, the database migrations, the security model, the owner app, the guest views, the PWA and the UI polish.

---

## License

MIT. See [LICENSE](./LICENSE). Security reports: see [SECURITY.md](./SECURITY.md).
