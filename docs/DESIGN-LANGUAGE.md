# Pronoia design language

**Soft rounded with Clinic teal and leaf.** Calm, clinical and friendly, with rounded type. Its only depth comes from the logo. Sources, highest first: the owner's instructions in the session, `design-reference/UI-BRIEF.md`, `design-reference/README.md`, `PRODUCT.md` section 15, `DESIGN-SCREENS.md`, `TECHNICAL.md` section 2. This file records the language as built in `app/globals.css`.

## 1. Colour

Eight colours exist. Every tint is mixed from them, never from black or grey. There is no dark theme; dark surfaces are the teal bands only.

| Token | Hex | Job | Rules |
| --- | --- | --- | --- |
| `--bg` | `#F1FAF5` | The page | |
| `--surface` | `#FBFEFC` | Cards, sheets, inputs, anything raised | |
| `--text` / `--primary` | `#004E64` | All text, main buttons, links, focus ring, progress fill | |
| `--muted-foreground` | `#337282` | Labels, captions, hints, secondary text | Never on a tint |
| `--health` | `#25A18E` | Health fills, Record tint, chart lines | As text only at 24px bold or larger; otherwise use `--text` |
| `--highlight` | `#7AE582` | The leaf: Daily tints, done, one highlight per screen | Never text; always with `--text` on it |
| `--border` | `#CDE0DF` | Card outlines, dividers, progress tracks | |
| `--input` | `#337282` | Input and select edges | Every field edge uses `--input`, never `--muted` |
| `--emergency` | `#E3170A` | Emergencies only | A filled red block always means an emergency |

### Derived colours (mixes of the eight)

| Token | Value | Use |
| --- | --- | --- |
| `--sea-tint` | `#CCEAE3` (18% health into bg) | Record tint, quiet fills |
| `--leaf-tint` | `#D3F5D8` (25% highlight into bg) | Daily tint, saved, warnings, highlights behind text |
| `--red-tint` | `#F8E2DF` (12% emergency into surface) | Emergency chips, Urgent badge, highlighted words |
| `--on-dark` | `#F1FAF5` | Text on teal bands, docks and tiles |
| `--on-dark-muted` | `color-mix(#F1FAF5 72%, #004E64)` = `#AECACC` | Muted text on dark bands only (not on the lighter dock sheen; use `--on-dark` there) |
| `--line-dark` | `color-mix(#F1FAF5 26%, #004E64)` | Dividers on dark bands |
| `--emergency-pressed` | `color-mix(#E3170A 85%, #004E64 15%)` = `#C11F18` | Emergency button pressed; red text on the page background |

### Logo depth

Used only on the logo tile, the wordmark, phone frames, the sign-in dock, the dark teal bands, the footer and the emergency card. Buttons, body text and emergency screens stay flat.

- `--logo-lit` `#296A7D`, `--logo-deep` `#003544` (taken from the brand SVG).
- Tile: `linear-gradient(161deg, lit, text 55%, deep)`.
- Sheen: radial gradient of 20% surface at the top left.
- Lift: `logo-deep` at 32%.

### shadcn/ui variables (TECHNICAL.md section 2)

shadcn's "secondary", "accent" and "destructive" are not Pronoia's secondary, accent and emergency.

| shadcn variable | Value | Job |
| --- | --- | --- |
| `--background` | `#F1FAF5` | Page |
| `--foreground` | `#004E64` | Text |
| `--card`, `--popover` | `#FBFEFC` | Cards, sheets, menus |
| `--primary` | `#004E64` | The one colour that means "press this" |
| `--primary-foreground` | `#FBFEFC` | Text on main buttons |
| `--secondary` | `#CCEAE3` | Second buttons, quiet fills |
| `--secondary-foreground` | `#004E64` | Text on it |
| `--muted`, `--accent` | `#E5F1EE` | Quiet backgrounds and hover states only |
| `--muted-foreground` | `#337282` | Secondary text |
| `--accent-foreground` | `#004E64` | Text on hover states |
| `--destructive` | `#E3170A` | Errors and delete: icon or edge only, never text or a fill |
| `--border` | `#CDE0DF` | Dividers |
| `--input` | `#337282` | Input edges |
| `--ring` | `#004E64` | Focus ring (`#7AE582` on dark bands) |
| `--chart-1` to `--chart-5` | `#004E64`, `#25A18E`, `#7AE582`, `#CCEAE3`, `#337282` | Line, second series, today, normal range, labels |
| `--radius` | `0.625rem` (10px) | Cards; shadcn `md` gives 8px for buttons |

Pronoia's own names exposed to Tailwind: `--health`, `--highlight`, `--highlight-foreground`, `--leaf-tint`, `--red-tint`, `--sea-tint`, `--emergency`, `--emergency-foreground`, `--emergency-pressed`, `--logo-lit`, `--logo-deep`.

### Token role rule

A background token is never a text colour, and a text token is never a background. In particular:

- `--muted` (`#E5F1EE`) is a background only: hover states and disabled fields. Text that means "muted" always uses `--muted-foreground` (`#337282`).
- Input edges (text fields, selects, code boxes) always use `--input` (`#337282`), never `--muted`.
- The only deliberate cross-uses: `--on-dark` / `--bg` text on `--text` / `--primary` dark bands (including the offline band), `--surface` / `--emergency-foreground` on `--emergency`, and `--highlight-foreground` on `--highlight`.

### Contrast

All text is at least 4.5 to 1 against what it sits on. Measured pairs:

| Text | On | Ratio |
| --- | --- | --- |
| `--text` `#004E64` | `--bg` / `--surface` | 8.7 / 9.1 |
| `--text` | sea-tint / leaf-tint / red-tint | 7.2 / 7.8 / 7.5 |
| `--muted-foreground` `#337282` | `--bg` / `--surface` | 5.1 / 5.3 |
| `--muted-foreground` | sea-tint / red-tint | 4.25 / 4.38 — **not allowed**, use `--text` |
| `--surface` / `--emergency-foreground` | `--emergency` | 4.71 |
| `--on-dark` | `--text` band | 8.7 |
| `--on-dark-muted` | `--text` band / `--logo-deep` | 5.3 / 7.6 |
| `--highlight` `#7AE582` | `--text` (text on highlight) | 5.9 |
| `--health` `#25A18E` as text | `--bg` / `--surface` | 3.0 / 3.15 — large bold only, otherwise `--text` |
| `--emergency` as text | `--bg` | 4.49 — **not allowed on the page**; use `--emergency-pressed` (5.7) or place it on `--surface` (4.71) |
| `--highlight` as text | anything light | 1.48 — never text |

Rules:

- Muted text is never placed on the sea, leaf or red tint; use `--text` there.
- Red is never text on the page background: `--emergency` on `--bg` is 4.49. On `--surface` it is 4.71, so short labels on cards (Dire, the 112 tag, the emergency big number) may use it.
- Form errors: message in `--text`, bold, with a red icon and a 2px red edge on the field.
- The statement reveal changes words from `--muted-foreground` (5.1) to `--text` (8.7) instead of fading opacity, so every word stays readable.
- The care-orbit nodes dim no lower than 0.8 opacity for the same reason.

## 2. Type

| Part | Rule |
| --- | --- |
| Headings | Nunito 800, letter-spacing 0, line-height 1.08–1.25 |
| Body | Nunito Sans 400, with 600 and 700 for emphasis; line-height 1.55 |
| Numbers | DM Mono 400 and 500, tabular figures and slashed zero (`font-feature-settings: "tnum","zero"`) on every number, code, dose, time and distance |
| Wordmark | "Pronoia" in Unbounded 800, letters overlapping, dotless ı with the spark as its dot |
| Google button | Google's G mark and colours; label follows the theme font (Nunito 800), per the owner |

Scale from the 18px base: display 61.2, title 37.8, section 27, card 22.5, body 18, small 15.12. On phones a screen title uses the section size; display is used only on the landing page. Small text is never a light weight. Opening quote marks hang outside the text edge. Fonts are loaded with `next/font` and served by the app.

## 3. Space, shape and layout

- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96 (`--sp-1` to `--sp-24`).
- Corners: 10px on cards, sheets and panels; 8px on buttons, inputs, tags and tiles; 42px on phone frames in marketing only.
- No shadows, except the logo depth above.
- Phone first at 390 by 844. Also check 320 (with the largest text setting), 768, 1024, 1440 and 1920.
- Laptop: a left rail replaces the bottom menu; content is at most 960 wide.
- Full-height screens use `svh`. Nothing scrolls sideways. Few alignment lines.

## 4. Components

- **Buttons:** main (`--text` fill, surface text), second (1.5px `--text` edge), quiet (text with underline), red emergency (emergency fill, surface text), destructive (text label with a red edge, never a filled red block). Height 48, 64 in emergency; Nunito 800; label never wraps; lifts 2px on hover, scales to 0.97 when pressed. The red Emergency button has the same look and place on every owner screen.
- **Google's button:** `#FFFFFF` fill, 1px `#747775` edge, `#1F1F1F` text, G at 22px, height 48, inside the teal dock (tile gradient and sheen, 6px padding, radius 10). The dock stacks at 460 wide or less.
- **Fields:** label above the field, one-line hint below in muted, 1.5px `--input` (`#337282`) edge — never `--muted` — 2px `--text` when focused, 48px tall, 8px corners, surface fill. Errors below the field, in words.
- **Six-digit code:** six boxes in two groups of three with a gap, DM Mono, paste fills all six, slashed zero, 44px+ targets.
- **Toggles, checkboxes, radios, sliders:** shadcn controls in our colours; nothing ticked in advance for sharing.
- **Tiles:** square-ish, 8px corners, icon and word, at least 88 by 88 in emergency.
- **Cards:** surface fill, 1px border, 10px corners, no shadow.
- **Rows:** label in `--muted-foreground` left, value 700 right, 1px border below. "Not answered" is italic, muted, 600 everywhere.
- **Tags:** small Nunito 800 on sea-tint (Record), leaf-tint (Daily) or red-tint (Emergency); text colour is `--primary`.
- **Progress:** 8px track in `--border`, `--text` fill; "Step 3 of 8" in words.
- **Sheets:** slide up on phones, centred panel on laptops; close with Esc, a Close button, or tapping outside; focus returns to what opened them.
- **Notices:** quiet line or card in the flow, never a banner. Saved: leaf-tint with `--text`. Warning: leaf-tint with a 4px `--text` rule on the left. Error: `--text` bold with a red icon. Offline: `--text` band with bg text.
- **Countdown and timers:** DM Mono, large, time in words for screen readers.
- **Score badges:** one shape for every score, always with the range ("33.0 ± 3.2 years").
- **Urgency badge:** the word plus one line of meaning. Dire: emergency fill, surface text. Urgent: red-tint with a 2px emergency edge. Soon: surface with a 2px `--text` edge. Self-care: leaf-tint fill.
- **Charts:** `--text` line or bar, sea-tint normal band, accent dot for today; numbers in DM Mono; a table for screen readers. Waterfall bars add exactly to the result.
- **QR block:** QR on surface with a quiet zone, print date under it, essentials as text beside it.
- **States:** empty (one line and one action), loading (outline of what is coming, answered within 0.4s), error (in words, with what to do), offline, permission asks for location, microphone and camera that explain why first and keep working if refused.
- **Icons:** Lucide only, bundled, never emoji, only where an icon helps.

## 5. Motion

- Easing `cubic-bezier(.2,.8,.2,1)`; spring `cubic-bezier(.34,1.56,.64,1)` for small pops; 24 fps or more.
- Every animation follows "reduce motion" and becomes a plain fade or nothing.
- Decorative motion lives on the landing page and in empty states only.
- Emergency screens: only the compression beat, the timers and the countdowns move. No looping motion in the emergency illustration, alert card or help panel.
- In the app, motion explains: sheets slide, saved items settle, numbers count once, a step slides to the next.

## 6. Emergency rules

Red band header with the local number as a tag; surface body, one thing per screen in large type; call bar fixed at the bottom; the local number and mute always on screen; targets at least 64px tall; nothing decorative moves. Urgency is always written in words, never colour alone. The red button, first-aid steps, local numbers and emergency card never ask for a code.

## 7. No slop

No purple or neon gradients; no row of three identical feature cards; no small label above every heading; no emoji as icons; no icon on every line; no decorative heartbeat animations; no invented numbers; no walls of text; no AI-default names; no motion for show on emergency screens.
