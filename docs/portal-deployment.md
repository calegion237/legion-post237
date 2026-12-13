# Member portal: what it needs to run in production

Status 2026-12-13: built and working locally on the `develop` branch. Nothing here has been merged to `main`, so the
live site has no portal yet. Merging to `main` deploys it (Workers Builds), so finish this list first.

## Worker secrets (Cloudflare, Worker `legion-post237`)
| Name | Why | Set? |
| --- | --- | --- |
| `SUPABASE_SECRET_KEY` | Server-only key: creates member accounts, writes the audit log, reads rate-limit counts. Never in the repo or browser. | **No: add before merging** |
| `RESEND_SENDONLY_API_KEY` | Sends the set-password emails. | Yes (see `email-and-dns.md`) |

The Supabase project URL and publishable key are public by design and live in `src/lib/supabase/config.ts`.

## Supabase settings already made (2026-12-13)
Custom SMTP through Resend; site URL `https://calegion237.org`; redirect allow-list for the live site and localhost; minimum
password 12; 30 auth emails/hour; TOTP enabled; **public sign-up disabled** (accounts are created only by the server for
roster members and admin-added users; the database also refuses any other address). Free plan: no leaked-password check
(dropped by the owner), no configurable session timeout.

## Before merging to `main`
1. Add `SUPABASE_SECRET_KEY` as a Worker secret.
2. Preview deployments (`develop`) use another origin, so password links from there only work if that origin is in the
   Supabase redirect allow-list. The live origin already is.
3. Confirm the Supabase project belongs to a Post-owned account (requirements section 7).
4. **Backups:** the roster is now in the database. Supabase's Free plan does not include managed backups. Either move to
   Pro, or export the roster regularly (the national export is the source of truth and can be re-imported). Decide who may
   request a restore (requirements open question 6).
5. Read the updated privacy notice (`/privacy`, section "The member portal") and confirm it is accurate.
6. Run `npm run db:test` and `npm run check`; walk through sign-in, MFA, import and the dashboard once on `develop`.

## Privacy and access checklist (card #28)
- Roster rows are reachable only through logged functions (`get_member`, `membership_summary`, import functions) and the
  server key; the API roles have no grant on `public.members` (tested).
- Roster and member-view access need an authenticator-verified session (tested).
- Uploaded CSVs are parsed in memory and never stored; only counts and field names go in the import history.
- The audit log is append-only and holds no passwords, codes or tokens.
- Portal pages send `no-store`, `X-Frame-Options: DENY` and no referrer.
- `.local_notes/` (the roster CSV) is git-ignored. Never commit it.
