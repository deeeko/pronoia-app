# Pronoia

**Health with foresight.** One health companion that keeps your medical record, tracks your day, and takes charge in an emergency, wherever in the world you are.

Pronoia is a web app (installable, phone first) built for a December 2026 buildathon. The app itself makes no calls to an AI model and uses no paid services: what a model would have done is done by fixed rules on the phone.

## What Pronoia is

People keep their health in pieces: a hospital file they never see, a fitness app that knows nothing medical, and nothing at all for the moment something goes wrong. Pronoia puts those pieces in one place. You sign in, build a real medical profile, log your day, and get one clear thing to do. When an accident or sudden illness happens, you say what happened and it guides you step by step using everything it knows about you, calls the right local number when it is serious, and briefs the people who come to help.

### Three services

| Service | What it is for | What sits under it |
| --- | --- | --- |
| **Record** | Who you are, medically | Medical profile · Labs and biological age · Timeline · Emergency card · Mail my doc |
| **Daily** | What you do each day | Move · Eat · Rest · Measure · Connect |
| **Emergency** | When something goes wrong | Tell what happened · Guided first aid · Call · Map · My response team · Handover · Recovery |

### Five views

Only the owner has an account. The other four are web pages that open from a scan or a link, with no app to install.

| View | Who | Opens with | Shows |
| --- | --- | --- | --- |
| Owner app | The owner | Google sign-in | Everything: Home, Record, Daily, Emergency, Settings |
| Bystander | A stranger helping | A scan of the emergency card, or nothing | The essentials the owner chose, big-button questions and first-aid steps |
| Responder | A paramedic or medic | The card, the incident link or a QR code, then a responder code | The incident first; after the code, the record, handover and calculators |
| Doctor | The owner's doctor | An emailed link plus a code the owner gives them | The summary the owner chose to send |
| Response team | Family, friends, the doctor | The link in an alert | Live location and status only |

### Rules the product keeps

- Everything is first-aid guidance and estimates, not a diagnosis. It does not replace emergency services.
- Fixed rules decide what a person in danger is told. Nothing is improvised.
- The red emergency button, the first-aid steps, local numbers and the emergency card never ask for a code or a sign-in.
- The call-taker's instructions come first; Pronoia goes quiet during the call.
- A skipped essential reads "Not answered", never a blank.
- Nothing is invented: every number comes from the engine or from the invented demo person.
- Your health data never goes to Google. Only your name, email and photo come from Google sign-in.
- Only essential cookies. No ads, no tracking.

## Build status

The build follows `design-reference/UI-BRIEF.md`, phases A to G. Every screen in `DESIGN-SCREENS.md` is tracked by number, grouped by phase, in [`SCREENS-CHECKLIST.md`](./SCREENS-CHECKLIST.md).

| Phase | What | Status |
| --- | --- | --- |
| A | Project set-up, design system, app shell, landing page, public pages | Done and approved |
| B | Sign-in, consent, profile steps 1, 2, 3 and 8, dashboard, timeline | Next |
| C | Emergency on the owner's phone, emergency card, bystander view | Planned |
| D | Daily: quick log, activity, meals, weekly target | Planned |
| E | Live on Vercel, Google sign-in published, polish pass (Tier 1 done) | Planned |
| F | Tier 2: guides and drill, response team, responder and doctor views, labs, settings, rest of profile | Planned |
| G | Tier 3: depth features | Planned |

### What phase A contains

- **Design system** (`app/globals.css`, `components/ui/`, [`docs/DESIGN-LANGUAGE.md`](./docs/DESIGN-LANGUAGE.md)):
  - Clinic teal and leaf: eight colours, every tint mixed from them, no black or grey.
  - Logo depth (tile gradient, sheen, lifted shadow) used only on the logo tile, wordmark, phone frames, sign-in dock, dark teal bands, footer and emergency card.
  - shadcn/ui variables mapped to the palette (TECHNICAL.md section 2), with Pronoia's own names (`--health`, `--highlight`, `--leaf-tint`, `--red-tint`, `--emergency`, `--input` and so on). No dark theme; the dark surfaces are the teal bands only.
  - Type from an 18px base: Nunito 800 headings, Nunito Sans body, DM Mono numbers (tabular figures, slashed zero), Unbounded 800 wordmark; fonts loaded with `next/font` and served by the app.
  - Components: buttons (main, second, quiet, red emergency, destructive), Google button in the teal dock, fields, six-digit code entry (two groups of three), toggles, checkboxes, radios, sliders, tiles, cards, rows with "Not answered", tags, progress, step progress, sheets and dialogs, notices, timers and countdowns, score badges, urgency badge in words, weekly bars, trend line, waterfall chart, QR code block, empty/loading/error states and permission asks.
  - Contrast checked: all text at least 4.5 to 1; muted text never on a tint; red never text on the page background.
- **Shared public shell** (`components/public/`): header with the logo wordmark and Sign in / Emergency help (leaving out only the button for the page you are on), a compact dark teal footer, and a custom 404 page.
- **Landing page** (`/`): the wordmark with the spark dot, the care orbit (8 nodes, drag or arrow keys, tap a node to read what it gets), the statement line, the three services pinned on scroll on laptops and stacked on phones with their phone screens and illustrations, the flipping emergency card, the response team alert, the country switcher, the rules it keeps, and the footer. Links go to the real pages. Share title, description, 1200×630 share picture and app icon included. Reduced motion respected; no decorative motion on emergency parts.
- **Public pages:**
  - `/signin`: two-column layout on laptops (dark teal panel with the spark, wordmark and "Health with foresight."; sign-in on the right), short panel on top on phones. Continue with Google in the shared teal dock, "No health data is ever sent to Google.", Privacy and Terms links, and the quiet "Someone hurt right now? Get emergency help" line. Problem states for cancelled, failed (with Try again) and under 18.
  - `/privacy`, `/terms`, `/cookies`: real pages in plain words, last-updated date at the top.
  - `/help`: emergency help for someone else, no account. Local number from location (permission explained first) or the country picker, big Call button, sea-tint Ambulance/Police/Fire tiles with icons, speaker guidance, and two columns on laptops. The guided first-aid steps arrive with the emergency flow in phase C.
- **Owner app shell** (`/app`): top bar with the logo tile and screen title, the red Emergency button with the local number, bottom menu on phones (Home, Record, Daily, Emergency), left rail with the wordmark on laptops, Settings from Home, and an offline band when the connection drops. The owner screens themselves arrive in phases B–D; the routes currently show a short placeholder.
- **Region packs** started in `content/regions/packs.json`: eight countries plus a global default (112), with language, units and handover format. The numbers are provisional until each pack is checked against an official source.
- **Docs:** `docs/DESIGN-LANGUAGE.md` (the design language as built) and `SCREENS-CHECKLIST.md` (every screen by number, by phase).

### Routes built so far

| Route | What |
| --- | --- |
| `/` | Landing page |
| `/signin` | Sign in with Google; `?problem=cancelled`, `?problem=failed`, `?problem=under18` |
| `/privacy`, `/terms`, `/cookies` | Public legal pages |
| `/help` | Emergency help with no account ("someone else", not personalised) |
| `/app` | Owner app shell; `/app/record`, `/app/daily`, `/app/emergency`, `/app/settings`, `/app/timeline` are shell placeholders for now |
| `/auth/google` | Starts sign-in (Google OAuth is connected in phase B) |
| any other path | The custom 404 page |

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # development server with live reload
# http://localhost:3000
```

Production build:

```bash
npm run build
npm run start      # serves on http://localhost:3000
```

Optional: set `NEXT_PUBLIC_SITE_URL` (for example `https://pronoia.vercel.app`) so the share image and links use the public address. Without it, the app uses `http://localhost:3000`.

## The stack

| Layer | Choice |
| --- | --- |
| App | Next.js (App Router) with React 19 and TypeScript in strict mode |
| Styling | Tailwind CSS v4; tokens live in `app/globals.css` |
| Components | shadcn/ui on Base UI, copied into `components/ui/` and themed as Pronoia's own |
| Icons | Lucide, bundled (never loaded at run time) |
| Fonts | Nunito, Nunito Sans, DM Mono, Unbounded — loaded with `next/font` and self-hosted |
| QR codes | `qrcode-generator` |
| Checks | Playwright against the running app (desktop and phone widths) |

Planned for later phases (from TECHNICAL.md): Supabase for sign-in and data, MapLibre with OpenStreetMap / Overpass / Nominatim / OSRM for maps, pdf-lib for PDFs, Recharts for charts, Serwist for offline, Vitest for engine tests.

## Project structure

| Path | Holds |
| --- | --- |
| `app/` | Routes and screens (`page.tsx`, `signin/`, `help/`, `privacy/`, `terms/`, `cookies/`, `app/`, `not-found.tsx`, `auth/google/`) |
| `components/ui/` | shadcn/ui components and Pronoia's own UI primitives (dock, buttons, input, code entry, urgency badge, score badge, step progress, notice, timer, permission ask, states, tags, tiles, rows, charts, app shell) |
| `components/landing/` | Landing page sections: wordmark, hero, care orbit, statement, services with scenes and phone screens, emergency card, response team, country switcher, promises, header, footer, panels |
| `components/public/` | Public shell, header actions, legal page layout, help flow |
| `content/regions/` | Region packs (emergency numbers, language, units, handover format) |
| `lib/` | Shared helpers and data (`utils.ts`, `regions.ts`, `landing-data.ts`) |
| `docs/` | `DESIGN-LANGUAGE.md` |
| `public/` | `logo.svg` |
| `engine/`, `rules/`, `functions/`, `server/`, `workers/`, `offline/`, `db/`, `tests/` | Added in the phases that need them |

## Design language

The full design language is in [`docs/DESIGN-LANGUAGE.md`](./docs/DESIGN-LANGUAGE.md): colours and derived tints, logo depth, the shadcn variable mapping, the token-role rule, the contrast table, type, spacing, components, motion, emergency rules and No slop.

In short: **Soft rounded with Clinic teal and leaf.** Only eight colours; tints are mixes of them, never black. Heading font Nunito 800, body Nunito Sans, numbers DM Mono with tabular figures and a slashed zero, wordmark Unbounded 800. Corners 10px on cards and 8px on buttons. No shadows except the logo's own depth. Phone first at 390×844, nothing scrolls sideways from 320 to 1920, every tap target at least 44 by 44, reduced motion respected.

## Checks before showing a phase

- 320, 390, 768, 1024, 1440 and 1920 wide in a real browser, with no sideways scroll.
- Tap targets at least 44 by 44 (64 in emergency).
- Keyboard focus visible everywhere, skip link on long pages.
- Reduced motion on and off.
- Worst-case data: a long name, "hydrochlorothiazide", six allergies, every essential "Not answered", Italian and French text, the largest text setting, no signal, location and microphone refused.
- The No slop list, the 17-point polish checklist and the Laws of UX rules.
- No console errors.
- Every text at least 4.5 to 1 against what it sits on.

## Privacy and secrets

`.env*` files and `.claude/settings.local.json` are ignored by git and are never committed. Never paste keys or tokens into issues, commits or chat. Health data is never sent to Google; names and email addresses are stored apart from health data; the owner can export or delete everything at any time.

## Credits

Borrowed work and its licences:

- [Next.js](https://nextjs.org/) — MIT.
- [React](https://react.dev/) — MIT.
- [Tailwind CSS](https://tailwindcss.com/) — MIT.
- [shadcn/ui](https://ui.shadcn.com/) — MIT. Its components are copied into `components/ui/` and themed as Pronoia's own; its licence notice is kept.
- [Base UI](https://base-ui.com/) — MIT (the accessible primitives under the shadcn/ui components).
- [Lucide](https://lucide.dev/) — ISC (icons).
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase — MIT (QR codes).
- [Playwright](https://playwright.dev/) — Apache-2.0 (end-to-end checks).
- Fonts, under the SIL Open Font License 1.1: [Nunito](https://fonts.google.com/specimen/Nunito) and [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans) by Vernon Adams and contributors, [DM Mono](https://fonts.google.com/specimen/DM+Mono) by Colophon Foundry, [Unbounded](https://fonts.google.com/specimen/Unbounded) by Studio Rentafont. Google's sign-in button uses Google's own G mark under Google's branding rules.

Ideas taken from open projects, never code (the full table is in `PRODUCT.md` section 22):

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
- Medical scores and formulas are credited to the papers that first published them (see `PRODUCT.md` section 12).
