# Screens checklist

Every screen in DESIGN-SCREENS.md by its number, grouped by the phases in `design-reference/UI-BRIEF.md`.
Ticked when built and checked. The tier in brackets is from PRODUCT.md section 16.

## Phase A: set-up, design system, app shell, landing page, public pages (T1)

- [x] 0.1 The look: colours, fonts, the numbers font, the size scale, spacing and corners
- [x] 0.2 Logo, app icon, and the picture shown when a link is shared (1200 by 630)
- [x] 0.3 Icons (Lucide, bundled)
- [x] 0.4 Buttons: main, second, quiet, red emergency, Google sign-in
- [x] 0.5 Fields: text, number with its unit, six-digit code entry
- [x] 0.6 Toggles, sliders, tiles, cards and lists
- [x] 0.7 The bottom menu and the top bar with the red button (left rail on laptops)
- [x] 0.8 Notices, sheets, countdown, timers and step progress
- [x] 0.9 Score badges, and the urgency badge in words as well as colour
- [x] 0.10 Charts: waterfall, trend line and weekly bars
- [x] 0.11 Map pins and the QR code block
- [x] 0.12 States every screen needs: empty, loading, error, offline, "not answered", permission asks
- [x] 0.13 Motion: the care orbit, the services on scroll, the card flip, the motion rules
- [x] 1.1 Sign in: Continue with Google, "No health data is ever sent to Google", privacy and terms, emergency help [T1]
- [x] 1.2 Sign-in problems: cancelled, failed, adults only [T1]
- [x] 1.3 Privacy policy page [T1]
- [x] 1.4 Terms page [T1]
- [x] 1.6 Landing page, first section: wordmark, promise, dock, emergency help, care orbit [T1]
- [x] 1.7 Landing page: the statement line [T1]
- [x] 1.8 Landing page: the three services with their phone screens [T1]
- [x] 1.9 Landing page: the emergency card, stranger side and paramedic side [T1]
- [x] 1.10 Landing page: the response team alert [T1]
- [x] 1.11 Landing page: works wherever you are, with the local numbers [T1]
- [x] 1.12 Landing page: the privacy and safety promises [T1]
- [x] 1.13 Landing page: footer with sign in, Privacy, Terms and Cookies, and the disclaimer [T1]
- [x] Cookies page (1.3/1.4 family; linked from the footer) [T1]
- [x] `/help`: public emergency help, "someone else", not personalised (entry; guided first-aid steps arrive in phase C) [T1]

## Phase B: sign-in, consent, profile steps 1, 2, 3, 8, dashboard, timeline (T1)

- [ ] 2.1 Consent: what is stored and who can see it [T1]
- [ ] 2.2 Profile step 1, Identity: name, date of birth, sex, photo [T1]
- [ ] 2.3 Profile step 2, Body: height, weight, waist [T1]
- [ ] 2.4 Profile step 3, Emergency essentials: blood group, allergies, medicines, conditions, devices, pregnancy; None / I have some / Not answered; medicine picker with "could not be checked" [T1]
- [ ] 2.5 Profile step 8, Sharing: what a card scan shows, live card preview [T1]
- [ ] 3.1 Dashboard: quick-log box, this week's activity and meals, record status, red button and local number [T1]
- [ ] 3.2 Main menu: Record, Daily, Emergency, Settings, red button on every screen [T1]
- [ ] 3.3 Timeline: every event in one list [T1]
- [ ] 4.1 Profile view and editing [T1]
- [ ] After step 8: "Your card is ready" with Print it and lock-screen next steps [T1]

## Phase C: emergency on the owner's phone, emergency card, bystander view (T1)

- [ ] 4.3 Emergency card: create it and show the QR code [T1]
- [ ] 6.1 Who is hurt: me, someone with Pronoia, someone else [T1]
- [ ] 6.2 Tell what happened: voice, text or the 12 tiles, keyword check [T1]
- [ ] 6.3 The big-button questions [T1]
- [ ] 6.4 The urgency level, in four versions [T1]
- [ ] 6.5 Call screen: full-screen call, number large, speaker, quiet during the call, ambulance/police/fire [T1]
- [ ] 6.6 "Tell the call-taker" card, accuracy, landmark box, country with "change" [T1]
- [ ] 6.7 First aid, one step at a time: voice, mute, timers, compression beat, record warnings [T1]
- [ ] 6.8 Map: nearest hospital or pharmacy, route and travel time [T1]
- [ ] 6.9 Care clock [no tier]
- [ ] 6.10 Below dire: "getting worse" button and "how are they now?" check [T1]
- [ ] 6.11 Crisis screen for self-harm or abuse [T1]
- [ ] 6.12 Working offline [no tier]
- [ ] 7.1 Bystander, from a card scan: essentials, big-button questions, first aid, call [T1]

## Phase D: Daily (T1)

- [ ] 5.1 Quick log, with the one-tap check and anything unread shown back [T1]
- [ ] 5.2 Activity log and the weekly target [T1]
- [ ] 5.3 Meal log with food search [T1]

## Phase E: live on Vercel, Google sign-in published, polish pass (T1 done)

- [ ] No new screens: deploy, publish Google sign-in, polish pass

## Phase F: Tier 2, in brief order

- [ ] Guides: first-aid guides and the how-to guides (UI-BRIEF section 10)
- [ ] 6.16 Practice drill: pretend buttons, "this is real", debrief, speed timer [T2]
- [ ] 6.13 Team alert: countdown and cancel, "Text my team" [T2]
- [ ] 6.14 Scene vitals: camera pulse, tap-to-count breathing, QR for responder [T2]
- [ ] 6.15 Children: "these steps are for adults, call first" [T2]
- [ ] 7.8 Response team: live location and status [T2]
- [ ] 7.9 Contact confirmation, with "remove me" [T2]
- [ ] 7.2 Responder: the incident, and the responder code entry [T2]
- [ ] 7.3 Responder: full record, self-writing history, handover [T2]
- [ ] 7.5 Doctor: link with code entry, summary and download [T2]
- [ ] 7.6 Doctor: wrong-code lock and expired-link page [T2]
- [ ] 7.7 The public doctor request page [T2]
- [ ] 4.5 Labs: type the nine values with their units [T2]
- [ ] 4.6 Labs: read-back, impossible values flagged, likely unit suggested [T2]
- [ ] 4.7 Labs: danger-range screen that hides the score [T2]
- [ ] 4.8 Biological age with its range, and the waterfall [T2]
- [ ] 4.10 Show the working: formula and source [T2]
- [ ] 4.11 Mail my doc: choose, preview, email twice, send [T2]
- [ ] 4.12 Mail my doc: the code shown to the owner, "cannot be recalled" warning [T2]
- [ ] 4.13 Doctor requests: approve or decline [T2]
- [ ] 4.14 Shared links: list and cancel [T2]
- [ ] 4.15 History of changes, with undo [T2]
- [ ] 4.16 The "your card was just scanned" notice [T2]
- [ ] 4.4 Wallet card, sticker and lock-screen picture; print date and reprint prompt [T2]
- [ ] 4.2 Body measures: body-mass index and waist-to-height ratio [no tier]
- [ ] 4.18 Export everything [no tier; password is T3]
- [ ] 4.19 Delete the account [no tier]
- [ ] 1.5 The six-digit code on a new device [T2]
- [ ] 2.6 Read-back of the essentials and "last confirmed" [T2]
- [ ] 2.7 Profile step 4, History [T2]
- [ ] 2.8 Profile step 5, Lifestyle [T2]
- [ ] 2.9 Profile step 6, People [T2]
- [ ] 2.10 Profile step 7, Wishes [T2]
- [ ] 2.11 Security checklist [T2]
- [ ] 3.1 Dashboard adds: one action today, readiness, biological age with its range [T2]
- [ ] 5.4 Meal planner [T2]
- [ ] 5.5 Pulse scan with the phone camera [T2]
- [ ] 5.6 Readiness detail and one action today [T2]
- [ ] 8.1 Settings home [T2]
- [ ] 8.2 Voice: choice, speed and test [T2]
- [ ] 8.3 Language, country, units, and the region pack in use [T2]
- [ ] 8.4 Security: two-step sign-in with its QR code, and the recovery codes [T2]
- [ ] 8.5 Idle lock [T2]
- [ ] 8.6 Devices and security activity [T2]
- [ ] 8.7 Privacy and sharing: card choices, shared links, request code, consent, download, delete [T2]
- [ ] 8.8 Emergency: card, response team, practice drill, alone check-in [T2]
- [ ] 8.9 Daily and reminders [T2]
- [ ] 8.10 About: privacy and terms, sources, versions [T2]
- [ ] 9.1 The idle lock screen [T2]
- [ ] 9.2 Recovery code entry [T2]
- [ ] 9.3 The 72-hour reset wait [T2]
- [ ] 9.4 Signing in on a new phone [T2]
- [ ] 10.1 Wallet card [T2]
- [ ] 10.2 Helmet or dashboard sticker [T2]
- [ ] 10.3 Lock-screen picture [T2]
- [ ] 10.4 The one-page doctor summary PDF [T2]
- [ ] 10.5 The handover PDF [T2]
- [ ] 10.7 Emails: Mail my doc, team alert, contact confirmation [T2]
- [ ] 10.8 Emails: new device, record opened, confirm the essentials, reprint the card [T2]

## Phase G: Tier 3

- [ ] 3.1 Dashboard adds: fitness age in words, and sleep [T3]
- [ ] 4.9 Lab trend [T3]
- [ ] 4.17 Access log [T3]
- [ ] 4.18 Export password [T3]
- [ ] 5.7 Sleep log [T3]
- [ ] 5.8 Manual readings [T3]
- [ ] 5.9 Fitness age: questions and the result in words [T3]
- [ ] 5.10 The walk-after-a-meal glucose curve [T3]
- [ ] 5.11 My circle: import, results and the social score [T3]
- [ ] 6.17 The "are you still OK?" check when the owner is alone [T3]
- [ ] 7.4 Responder: the clinical calculators [T3]
- [ ] 8.6 Sign out everywhere [T3]
- [ ] 8.10 The "something was wrong" form [T3]
- [ ] 10.6 The incident report PDF [T3]
- [ ] 10.9 Email: recovery check-in reminder [T3]
- [ ] 11.1 Travel notice on arrival in another country [T3]
- [ ] 11.2 The emergency profile translated for local responders [T3]
- [ ] 11.3 Region pack status: which pack is in use and how complete it is [no tier]
