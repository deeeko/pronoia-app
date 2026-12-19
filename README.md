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

![Flowchart: the owner presses the red Emergency button, answers fixed questions, urgency is set by red-flag rules, the call screen and guided first aid run, a 3+3 paramedic code is made, the response team is alerted, a responder unlocks the record and gets a handover](docs/diagrams/05-emergency-owner.svg)

1. **Press.** The red Emergency button is in the top bar of every screen and in the bottom navigation. The flow opens without chrome, with 64px targets.
2. **Tell what happened.** Fixed questions gather only the facts that matter. The engine and the red-flag rules set the urgency; urgency only goes up automatically, and unknown is never treated as safe.
3. **Call and guide.** At Urgent or Dire the call screen puts the local number one tap away and the care clock starts. First-aid steps follow one at a time, personalised from the record.
4. **Make the code.** A six-digit code, shown 3+3, is made for this emergency. Only a salted hash is stored.
5. **Alert the team.** Confirmed response-team members get a link to live status and the map, and can read the code to the paramedic.
6. **Hand over.** The responder enters the code and gets the incident, the full record, a SAMPLE history filled from the record and the handover in the country's format.

## How the rest connects

**Sign in and join.** Google is the only sign-in. A database trigger creates the identity, the random person link and an empty profile on first sign-in; consent and four joining steps follow, and returning owners resume where they stopped.

![Flowchart: sign in with Google, consent, joining steps 1, 2, 3 and 8, the card is ready, Home](docs/diagrams/02-signin-joining.svg)

**The bystander.** Scanning the card opens `/c/<token>`. First aid and the local number always show; a protected card (the default) shows only a code box for the paramedic, while the owner may tick essentials to show to everyone. Every view is logged.

![Flowchart: scan the QR code, get the public card, protected card shows first aid and a code box, big-button questions, first-aid steps, call](docs/diagrams/06-bystander.svg)

**The responder.** The 3+3 code is scoped to one card token, expires in 30 minutes, works once and locks after five wrong tries. A valid code opens the record for that owner and writes an access-log entry.

![Sequence diagram: paramedic enters the 3+3 code, server redeems it, record and handover return](docs/diagrams/07-responder-unlock.svg)

**The record, the card and the QR code.** One function builds every line of the card for the screen, the print-out and the lock screen; the QR code is drawn in the app, never sent to an outside service.

![Flowchart: record answers build the card front, sharing ticks, QR code opens the public card](docs/diagrams/03-card-qr.svg)

**Daily, the timeline and the record.** Every save, scan, incident, lab report and card change is a row in one timeline, written by a trigger in the same transaction as the change.

![Flowchart: quick log, activity and meals save, trigger writes the timeline, record and scores update](docs/diagrams/04-daily-timeline.svg)

**The response team.** Contacts are on the team only after they confirm the invite. They see live location, status in words, last updated, and the code for the paramedic, nothing else from the record.

![Flowchart: invite link, contact confirms, alert on emergency, live status and map, paramedic code](docs/diagrams/08-response-team.svg)

**The doctor and Mail my doc.** The owner sends a summary fixed at send time; the doctor opens it with a link and the code the owner hands over.

![Flowchart: owner chooses what to send, the summary is built, doctor enters the code and sees the summary only](docs/diagrams/09-doctor-mail.svg)

**Labs and biological age.** Results are entered in the owner's unit, stored in the canonical unit, scored with PhenoAge and its range, and flagged when a critical value means a clinician should see them.

![Flowchart: lab values entered, converted, stored, timeline lab report, PhenoAge score with critical value rule](docs/diagrams/10-labs-age.svg)

**Privacy and access.** Row-level security is enabled and forced on every table, and `anon` has no table privileges. The only guest access is through named security-definer functions, each scoped to one token, rate limited and logged.

![Flowchart: public, guest and owner access paths all reach Postgres through row-level security and write to the access log](docs/diagrams/11-privacy-access.svg)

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

- [docs/diagrams/](docs/diagrams/): every end-to-end flow as a diagram, with its source
- [docs/DESIGN-LANGUAGE.md](docs/DESIGN-LANGUAGE.md): palette, type, components and motion
- [docs/PHASE-B-DECISIONS.md](docs/PHASE-B-DECISIONS.md): approved decisions
- [db/README.md](db/README.md): every migration and how to apply it
- [SECURITY.md](SECURITY.md): reporting a vulnerability

## Built with Fireworks Nexus

Pronoia was built during the Fireworks Ultra-fast Buildathon (14–20 December 2026) with **Fireworks Nexus** (Nexus Auto) driving the OpenCode coding agent. Nexus wrote the product code across every phase: the engine, the 21 database migrations, the security model, the owner app, the guest views, the PWA and the UI polish.

## License

MIT. See [LICENSE](LICENSE).
