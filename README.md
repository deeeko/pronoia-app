# Pronoia

**Health with foresight.**

[![CI](https://github.com/deeeko/pronoia-app/actions/workflows/ci.yml/badge.svg)](https://github.com/deeeko/pronoia-app/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Your record, your day, and your emergency, in one place that speaks for you when you can't.

Pronoia is a health companion for the moments that matter. It keeps the medical record you never carry, turns the small habits of your day into foresight, and takes charge when something goes wrong: guiding you step by step, calling the right local number, briefing the people who come to help, and opening only what should be seen to the people who should see it. The name is the Greek word for foresight: thinking ahead, and making provision before it is needed.

**[Live app](https://pronoia-app.vercel.app)** · **[Sign in](https://pronoia-app.vercel.app/signin)** · **[Privacy](https://pronoia-app.vercel.app/privacy)** · **[Terms](https://pronoia-app.vercel.app/terms)** · **[Emergency help, no account](https://pronoia-app.vercel.app/help)** · **[Clinical calculators](https://pronoia-app.vercel.app/calculators)**

![Pronoia home on a phone: quick log, this week, your record, and the red Emergency button](public/screenshots/home-narrow.png)

Someone collapses at a bus stop. A stranger wants to help but does not know their blood group, allergies or medicines. A paramedic arrives and asks six questions to someone who cannot answer. The answers exist, scattered across a hospital file nobody carries and a memory that is unavailable at the one moment it matters. Pronoia closes that gap from both sides: the owner carries a card that opens the right information to the right person, and the app guides everyone through what to do next.

Built for the **Fireworks Ultra-fast Buildathon**, Indie track.

| Emergency, guided | Home, desktop | Emergency, desktop |
|---|---|---|
| ![Emergency flow on a phone](public/screenshots/emergency-narrow.png) | ![Home on desktop](public/screenshots/home-wide.png) | ![Emergency on desktop](public/screenshots/emergency-wide.png) |

## The three services

| Service | What it is for | What sits under it |
|---|---|---|
| **Record** | Who you are, medically | Profile · Labs and biological age · Timeline · Emergency card · Mail my doc |
| **Daily** | What you do each day | Quick log · Activity · Meals · Custom foods |
| **Emergency** | When something goes wrong | Fixed-rule triage · Guided first aid · Call · Map · Response team · Paramedic code · Handover · Recovery |

Record is the foundation, Daily keeps it current, and Emergency uses both: guidance is personalised from the record, and the day's logs fill in what a medic would ask.

## Try it in 60 seconds

1. Open **[pronoia-app.vercel.app](https://pronoia-app.vercel.app)** and press **Open Pronoia** (or **Sign in**), then continue with Google.
2. Join in four steps: who you are, your body (BMI and waist-to-height from the engine), emergency essentials, and what a stranger sees. Make your card and see it ready to print or set as a lock screen.
3. On Home, log a moment with the quick log, then open **Timeline** and watch it appear.
4. Press the red **Emergency** button. Answer the fixed questions and follow the guided first-aid steps; try **Practise a drill** for a rehearsal with a debrief.
5. Open your card's QR link on a second phone, or open `/c/<token>`: that is what a stranger sees.

## What you can do

- **Your record:** a full medical profile built once and grown over time, with labs, biological age and a timeline of everything that happened, newest first.
- **Emergency essentials:** blood group, allergies, medicines, conditions, implants and devices, pregnancy. Medicine names are suggested and checked against a bundled list of 98 generic names from the WHO Model List of Essential Medicines and INN.
- **The emergency card:** blood group and the essentials you tick, drawn in the app with its own QR code, ready to print at wallet size or save as a lock-screen picture. Rotate it and every old printout stops working.
- **Daily logging:** quick log from typed or spoken words, activities, meals from the list or your own custom foods with calories. Everything feeds the timeline and the record.
- **Emergency, guided:** one red button on every screen. Fixed red-flag rules set the urgency, first aid comes one step at a time, the right local number is one tap away, and the guidance changes with your record (an aspirin allergy removes aspirin; a blood thinner adds a bleeding warning).
- **The paramedic code:** a 3+3 code made for each emergency when it reaches Urgent or Dire. It lasts 30 minutes, works once, locks after five wrong tries, and only opens that card's record.
- **For the people around you:** a bystander scans the card; a responder unlocks the full record, a self-writing handover and clinical calculators; a response team confirms an invite and sees live status, a map and the paramedic code; a doctor opens only the summary you send.
- **Labs and biological age:** enter results in your own unit; PhenoAge with its range and waterfall, and a critical value hides the age and points to a clinician.
- **Mail my doc:** the summary is fixed at the moment you send it, and the doctor needs the code you give them.
- **Privacy and control:** every view is written to an access log that cannot be edited; two-step verification guards sharing, mailing and exporting; an idle lock protects the phone.
- **Installable and offline:** first aid, your card and local numbers stay reachable with no signal; logs made offline sync when the connection returns.

## How an emergency works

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

1. **Press.** The red Emergency button is in the top bar of every screen and in the bottom navigation. The flow opens without chrome, with 64px targets.
2. **Tell what happened.** Fixed questions gather only the facts that matter. The engine and the red-flag rules set the urgency; urgency only goes up automatically, and unknown is never treated as safe.
3. **Call and guide.** At Urgent or Dire the call screen puts the local number one tap away and the care clock starts. First-aid steps follow one at a time, personalised from the record.
4. **Make the code.** A six-digit code, shown 3+3, is made for this emergency. Only a salted hash is stored.
5. **Alert the team.** Confirmed response-team members get a link to live status and the map, and can read the code to the paramedic.
6. **Hand over.** The responder enters the code and gets the incident, the full record, a SAMPLE history filled from the record and the handover in the country's format.

## How the rest connects

**Sign in and join.** Google is the only sign-in. A database trigger creates the identity, the random person link and an empty profile on first sign-in; consent and four joining steps follow, and returning owners resume where they stopped.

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

**The bystander.** Scanning the card opens `/c/<token>`. First aid and the local number always show; a protected card (the default) shows only a code box for the paramedic, while the owner may tick essentials to show to everyone. Every view is logged.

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

**The responder.** The 3+3 code is scoped to one card token, expires in 30 minutes, works once and locks after five wrong tries. A valid code opens the record for that owner and writes an access-log entry.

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

**The record, the card and the QR code.** One function builds every line of the card for the screen, the print-out and the lock screen; the QR code is drawn in the app, never sent to an outside service.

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

**Daily, the timeline and the record.** Every save, scan, incident, lab report and card change is a row in one timeline, written by a trigger in the same transaction as the change.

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

**The response team.** Contacts are on the team only after they confirm the invite. They see live location, status in words, last updated, and the code for the paramedic, nothing else from the record.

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

**The doctor and Mail my doc.** The owner sends a summary fixed at send time; the doctor opens it with a link and the code the owner hands over.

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

**Labs and biological age.** Results are entered in the owner's unit, stored in the canonical unit, scored with PhenoAge and its range, and flagged when a critical value means a clinician should see them.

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

**Privacy and access.** Row-level security is enabled and forced on every table, and `anon` has no table privileges. The only guest access is through named security-definer functions, each scoped to one token, rate limited and logged.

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

## Safety

- **Fixed rules decide urgency.** Every triage decision, score, first-aid step and wording comes from a reviewable rule table and pure TypeScript, versioned and replayed exactly. The same input always gives the same answer.
- **Protected by default.** A card starts protected. A stranger sees first aid, the local number and a code box; only the owner's ticks or a valid paramedic code open more.
- **Least privilege for every guest.** A responder code is single-use, 30 minutes, five tries, scoped to one card. A doctor needs a code the owner hands over. A team member must confirm first. Every view is logged.
- **The database is the boundary.** Forced row-level security on every table, security-definer functions with empty `search_path`, append-only `access_log` and `security_events`, and `db/security_audit.sql` checking every policy, grant and function.
- **Identity apart from health data.** Health rows carry only a random `person_id`; the link to the sign-in account is read through one function.
- **Encrypted at rest.** Sensitive fields are sealed with AES-256-GCM; the key lives only in the server environment. Two-step verification adds TOTP, recovery codes and a 72-hour reset wait; the idle lock uses a PBKDF2 PIN.
- **Headers and hygiene.** Content-Security-Policy and HSTS on every response, `no-store` and `noindex` on private pages, preview pages return 404 in production. No advertising, no tracking, essential cookies only.
- **Guidance, not diagnosis.** Everything is first-aid guidance and estimates; it does not replace emergency services, and the call-taker's instructions come first.

## What's real

| What | Status | Proof |
|---|---|---|
| Live app, installable PWA with offline shell | **Live** | [pronoia-app.vercel.app](https://pronoia-app.vercel.app) |
| Owner app: Home, Record, Daily, Emergency, Guides, Timeline, Settings | **Live** | Sign in at [/signin](https://pronoia-app.vercel.app/signin) |
| Guest views: bystander, responder, response team, doctor | **Live** | Built and tested end to end |
| Fixed-rule engine: 13 pure TypeScript modules | **Tested** | 158 automated tests, `npm test` |
| Database: 21 additive migrations, forced row-level security | **Tested** | `db/security_audit.sql`, every check passes |
| Security: AES-256-GCM fields, TOTP two-step, PBKDF2 idle lock, rate limits, audit logs | **Tested** | 158 tests and the security audit |
| Type check in strict mode | **Clean** | `npx tsc --noEmit` |
| Built with Fireworks Nexus | **Live** | Nexus wrote the product code through OpenCode |

## Built with

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · shadcn/ui on Base UI · Lucide · Supabase (Postgres, Auth, forced row-level security) · `qrcode-generator` · Vercel · Fireworks Nexus (Nexus Auto) with the OpenCode coding agent.

## Run it

Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 158 tests
npx tsc --noEmit   # strict type check
```

Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `PRONOIA_FIELD_KEY` (server only, AES-256-GCM key). Enable Google as a Supabase provider and add `/auth/callback` to the Redirect URLs. Apply the migrations in `db/migrations/` in order in the Supabase SQL Editor; full notes in [db/README.md](db/README.md). Deploy on Vercel with build command `npm run build`.

## Docs

- [docs/DESIGN-LANGUAGE.md](docs/DESIGN-LANGUAGE.md): palette, type, components and motion
- [docs/PHASE-B-DECISIONS.md](docs/PHASE-B-DECISIONS.md): approved decisions
- [db/README.md](db/README.md): every migration and how to apply it
- [SECURITY.md](SECURITY.md): reporting a vulnerability

## Built with Fireworks Nexus

Pronoia was built during the Fireworks Ultra-fast Buildathon (14–20 December 2026) with **Fireworks Nexus** (Nexus Auto) driving the OpenCode coding agent. Nexus wrote the product code across every phase: the engine, the 21 database migrations, the security model, the owner app, the guest views, the PWA and the UI polish.

## License

MIT. See [LICENSE](LICENSE).
