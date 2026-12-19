# Pronoia

**Health with foresight.**

[![CI](https://github.com/deeeko/pronoia-app/actions/workflows/ci.yml/badge.svg)](https://github.com/deeeko/pronoia-app/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Your record, your day, and your emergency, in one place that speaks for you when you can't.

Pronoia is a health companion for the moments that matter. It keeps the medical record you never carry, turns the small habits of your day into foresight, and takes charge when something goes wrong: guiding you step by step, calling the right local number, briefing the people who come to help, and opening only what should be seen to the people who should see it. The name is the Greek word for foresight: thinking ahead, and making provision before it is needed.

**[Live app](https://pronoia-app.vercel.app)** · **[Sign in](https://pronoia-app.vercel.app/signin)** · **[Privacy](https://pronoia-app.vercel.app/privacy)** · **[Terms](https://pronoia-app.vercel.app/terms)** · **[Emergency help, no account](https://pronoia-app.vercel.app/help)** · **[Clinical calculators](https://pronoia-app.vercel.app/calculators)**

Someone collapses at a bus stop. A stranger wants to help but does not know their blood group, allergies or medicines. A paramedic arrives and asks six questions to someone who cannot answer. The answers exist, scattered across a hospital file nobody carries and a memory that is unavailable at the one moment it matters. Pronoia closes that gap from both sides: the owner carries a card that opens the right information to the right person, and the app guides everyone through what to do next.

Built for the **Fireworks Ultra-fast Buildathon**, Indie track.

| Home, phone | Emergency, phone |
|---|---|
| ![Home on a phone: quick log, this week, your record, and the red Emergency button](public/screenshots/home-narrow.png) | ![Emergency flow on a phone](public/screenshots/emergency-narrow.png) |

| Home, desktop | Emergency, desktop |
|---|---|
| ![Home on desktop](public/screenshots/home-wide.png) | ![Emergency on desktop](public/screenshots/emergency-wide.png) |

## The three services

| Service | What it is for | What sits under it |
|---|---|---|
| **Record** | Who you are, medically | Profile · Labs and biological age · Timeline · Emergency card · Mail my doc |
| **Daily** | What you do each day | Quick log · Activity · Meals · Custom foods |
| **Emergency** | When something goes wrong | Fixed-rule triage · Guided first aid · Call · Map · Response team · Paramedic code · Handover |

Record is the foundation, Daily keeps it current, and Emergency uses both: guidance is personalised from the record, and the day's logs fill in what a medic would ask.

## Try it in 60 seconds

1. Open **[pronoia-app.vercel.app](https://pronoia-app.vercel.app)**, press **Sign in**, then **Continue with Google**.
2. Join in four steps: who you are, your body (BMI and waist-to-height from the engine), emergency essentials, and what a stranger sees. Make your card and see it ready to print or set as a lock screen.
3. On Home, log a moment with the quick log, then open **Timeline** and watch it appear.
4. Press the red **Emergency** button. Answer the fixed questions and follow the guided first-aid steps; try **Practise a drill** for a rehearsal with a debrief.
5. Open your card's QR link on a second phone, or open `/c/<token>`: that is what a stranger sees.

## What you can do

- **Your record:** a full medical profile built once and grown over time, with labs, biological age and a timeline of everything that happened, newest first.
- **Emergency essentials:** blood group, allergies, medicines, conditions, implants and devices, pregnancy. Medicine names are suggested and checked against a bundled list of 98 generic names from the WHO Model List of Essential Medicines and INN.
- **The emergency card:** blood group and the essentials you tick, drawn in the app with its own QR code, ready to print at wallet size or save as a lock-screen picture. Rotate it and every old printout stops working.
- **Daily logging:** quick log from typed or spoken words, activities, meals from the list or your own custom foods with calories. Everything feeds the timeline and the record.
- **Emergency, guided:** one red button on every screen. Fixed red-flag rules set the urgency, first aid comes one step at a time, the right local number is one tap away, and your record adds warnings when you are the one hurt (a blood thinner, for example, adds a bleeding warning).
- **The paramedic code:** a 3+3 code made for each emergency when it reaches Urgent or Dire. It lasts 30 minutes, works once, locks after five wrong tries, and only opens that card's record.
- **For the people around you:** a bystander scans the card; a responder unlocks the full record and a handover prefilled from it; a confirmed team member opens the card details you chose to share; a doctor opens a summary of your record with the code you give them. Clinical calculators are public at `/calculators`.
- **Labs and biological age:** enter results in your own unit; PhenoAge is always shown with its range.
- **Mail my doc:** prepares a summary of your record for your own email app. Separately, a doctor link opens your current summary with a one-time code.
- **Privacy and control:** every card and record opening is written to a log you can read but nobody can edit from the app; two-step verification guards sharing changes, doctor links and data export; an idle lock protects the phone.
- **Installable and offline:** first aid, your card and local numbers stay reachable with no signal once you have opened them on your phone.

## How an emergency works

<img src="docs/diagrams/01-emergency.svg" alt="Flowchart: the emergency flow from the red button to the handover" width="820">

1. **Press.** The red Emergency button is in the top bar of every screen and in the bottom navigation. The flow opens without chrome, with 64px targets.
2. **Tell what happened.** Fixed questions gather only the facts that matter. The engine and the red-flag rules set the urgency; urgency only goes up automatically, and unknown is never treated as safe.
3. **Call and guide.** At Urgent or Dire the call screen puts the local number one tap away and the care clock starts. First-aid steps follow one at a time, personalised from the record.
4. **Make the code.** A six-digit code, shown 3+3, is made for this emergency. Only a salted hash is stored.
5. **Share with your team.** Confirmed members can open the card details you chose to share from their invite link.
6. **Hand over.** The responder enters the code and gets the full record, a SAMPLE history filled from it and a handover (ATMIST in the UK, MIST in the US, a standard format elsewhere).

## How the rest connects

**Sign in and join.** Google is the only sign-in. A database trigger creates the identity, the random person link and an empty profile on first sign-in; consent and four joining steps follow, and returning owners resume where they stopped.

<img src="docs/diagrams/02-signin-joining.svg" alt="Flowchart: sign in, consent, joining steps and Home" width="820">

**The bystander.** Scanning the card opens `/c/<token>`. First aid and the local number always show; a protected card (the default) shows only a code box for the paramedic, while an owner who sets the card to open shows the essentials they ticked. Card openings are logged.

<img src="docs/diagrams/03-bystander.svg" alt="Flowchart: what a bystander sees after scanning the card" width="820">

**The responder.** The 3+3 code is scoped to one card token, expires in 30 minutes, works once and locks after five wrong tries. A valid code opens the record for that owner and writes an access-log entry.

<img src="docs/diagrams/04-responder.svg" alt="Sequence diagram: a paramedic redeems the 3+3 code" width="820">

**The record, the card and the QR code.** One function builds every line of the card for the screen, the print-out and the lock screen; the QR code is drawn in the app, never sent to an outside service.

<img src="docs/diagrams/05-card-qr.svg" alt="Flowchart: the emergency card and its QR code" width="820">

**Daily, the timeline and the record.** Logs, scans, lab results and card changes are rows in one timeline, written by database triggers in the same transaction as the change.

<img src="docs/diagrams/06-daily-timeline.svg" alt="Flowchart: daily logs feed the timeline and the record" width="820">

**The response team.** Contacts are on the team only after they confirm the invite. They see only the card details the owner ticked, nothing else from the record.

<img src="docs/diagrams/07-response-team.svg" alt="Flowchart: response team invite and shared card" width="820">

**The doctor and Mail my doc.** Mail my doc writes a summary into the owner's own email app. A doctor link opens the current record summary with the one-time code the owner hands over.

<img src="docs/diagrams/08-doctor-mail.svg" alt="Flowchart: doctor link and Mail my doc" width="820">

**Labs and biological age.** Results are entered in the owner's unit, stored in the canonical unit, and scored with PhenoAge and its range.

<img src="docs/diagrams/09-labs-age.svg" alt="Flowchart: labs and biological age" width="820">

**Privacy and access.** Row-level security is enabled and forced on every table, and `anon` has no table privileges. The only guest access is through named security-definer functions, each tied to one link; codes lock after five wrong tries, and card and record openings are logged.

<img src="docs/diagrams/10-privacy-access.svg" alt="Flowchart: privacy and access control" width="820">

## Safety

- **Fixed rules decide urgency.** Every triage decision, score, first-aid step and wording comes from a reviewable rule table and pure TypeScript, with the triage rules and formulas versioned. The same input always gives the same answer.
- **Protected by default.** A card starts protected. A stranger sees first aid, the local number and a code box; only the owner's ticks or a valid paramedic code open more.
- **Least privilege for every guest.** A responder code is single-use, 30 minutes, five tries, scoped to one card. A doctor needs a code the owner hands over. A team member must confirm first. Card and record openings are logged.
- **The database is the boundary.** Forced row-level security on every table, security-definer functions with empty `search_path`, access logs the owner can read but not change, append-only `security_events`, and `db/security_audit.sql` checking every policy, grant and function.
- **Identity apart from health data.** Health rows carry only a random `person_id`; the link to the sign-in account is read only inside database functions.
- **Encrypted at rest.** Allergies, medicines, conditions, devices and contacts are sealed with AES-256-GCM; the key lives only in the server environment. Two-step verification adds TOTP and recovery codes; the idle lock uses a PBKDF2 PIN.
- **Headers and hygiene.** Content-Security-Policy and HSTS on every response, `no-store` and `noindex` on private pages, preview pages return 404 in production. No advertising, no tracking, essential cookies only.
- **Guidance, not diagnosis.** Everything is first-aid guidance and estimates; it does not replace emergency services, and the call-taker's instructions come first.

## What's real

| What | Status | Proof |
|---|---|---|
| Live app, installable PWA with offline shell | **Live** | [pronoia-app.vercel.app](https://pronoia-app.vercel.app) |
| Owner app: Home, Record, Daily, Emergency, Guides, Timeline, Settings | **Live** | Sign in at [/signin](https://pronoia-app.vercel.app/signin) |
| Guest views: bystander, responder, response team, doctor | **Live** | Open from a card, code or link |
| Fixed-rule engine: 13 pure TypeScript modules | **Tested** | Part of 158 automated tests, `npm test` |
| Database: 21 additive migrations, forced row-level security | **Tested** | Checks in `db/security_audit.sql` |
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
