# Phase B decisions

Approved by the owner on 17 December 2026, after the approved designs in
`design-reference/app-preview/` were compared with `UI-BRIEF.md` and the database tables.
Where the mock-ups and these decisions differ, these decisions win.

1. **Pregnancy** answers are **Yes / No / Not answered** (not "None / I have some"). They map to
   the `profiles.pregnancy` values `yes`, `no` and `not_answered`.
2. **Step 1, Who you are**
   - **Sex at birth:** Female / Male / Intersex. "Not answered" is the starting state, and a chosen
     answer can be cleared back to it.
   - **Photo:** show the Google photo only. "Add a photo" stays hidden for now, because Storage is
     not used.
   - **Date of birth:** the full date is kept in `identities.date_of_birth`; `profiles` keeps the
     birth month and year only.
3. **Body, sharing ticks and the emergency card** need migration `0002`, built as its own step.
   **Weight units are kg and lb only** (no stone).
4. **Home:** "This week" and the quick log show empty states until phase D, never sample numbers.
   The Guides link in the rail and the "Take a short look round" card stay hidden until phase F.
5. **Timeline:** database wording is mapped to screen wording (for example "Consent agreed" shows as
   "You joined Pronoia · consent given"). All filters stay; an empty filter shows the empty state.
6. **Joining shell:** `components/ui/join-shell.tsx` takes the lead line per screen. On every screen
   steps 4–7 stay "Later, from Record" and are never ticked.
7. **Leaf green (`--highlight`) as text** is allowed only on the dark card tile (5.9 to 1), nowhere
   else.

The person shown in the mock-ups is made-up sample content. It is never put in the database or in the
code; the app shows the signed-in person's own data, and anything not filled in reads "Not answered".
