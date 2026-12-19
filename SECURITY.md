# Security policy

Pronoia holds medical information, so security reports are taken seriously.

## Reporting a vulnerability

Please report security issues **privately** through GitHub's private vulnerability reporting on this repository (Security tab → Report a vulnerability). Do not open a public issue for a vulnerability, and never include real health data, API keys, session cookies or account details in a report.

Include what you found, how to reproduce it, and the impact you expect. You will get an acknowledgement as soon as possible.

## Scope

- The live app and its public routes: landing, sign-in, consent, joining, the owner app, and the guest views (`/c/`, `/responder/`, `/team/`, `/doctor/`).
- The database functions and row-level security policies in `db/migrations/`.

## What the app already does

- Row-level security is enabled and forced on every table; `anon` has no table privileges.
- Guest access goes only through named security-definer functions, each tied to one link. Codes lock after five wrong tries, and card and record openings are written to a log the owner can read but not change.
- Sensitive record fields are encrypted at rest with AES-256-GCM; keys live only in the server environment.
- Private pages send `no-store` and `noindex`; Content-Security-Policy and HSTS are applied to every response.
- `db/security_audit.sql` checks every policy, grant and function.

## Out of scope

- Reports that require access to another person's account or device.
- Denial-of-service or volumetric attacks.
- Missing headers or settings on third-party services (Supabase, Vercel, Google).
