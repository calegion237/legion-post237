# Email and DNS setup for calegion237.org

Set up on 2026-12-13. No secrets are recorded here; keys live in the local `.env` (git-ignored) and, once the
app uses them, in Cloudflare Worker secrets.

## Accounts

- Domain registrar: Porkbun (account `CAPost237`).
- DNS, hosting and Email Routing: Cloudflare. Zone `calegion237.org`, zone ID `9450281f753a22d7888cbe12c56231be`.
- Outbound email: Resend.
- Owner and recovery mailbox for all of the above: `calegion237@gmail.com`.

## Incoming mail (root domain)

Cloudflare Email Routing forwards mail for `calegion237.org` to the Gmail inbox above. Its records live on the
root domain: three MX records (`route1`/`route2`/`route3.mx.cloudflare.net`), an SPF TXT
(`v=spf1 include:_spf.mx.cloudflare.net ~all`) and a DKIM TXT (`cf2024-1._domainkey`). Do not replace or merge
these when adding other mail services.

## Outgoing mail (Resend)

- Sending domain: `send.calegion237.org`, region `us-east-1` (Resend has no US West region).
- Resend domain ID: `a6f6c23f-41fc-4ec4-ac36-057627c2c064`. Status: verified.
- A subdomain keeps the sending records away from the Email Routing records on the root domain.
- Send from an address on that subdomain, e.g. `noreply@send.calegion237.org`.
- The sending domain cannot receive replies. Set `Reply-To` to the Post's monitored mailbox (see issue #15).

DNS records Resend required, all DNS-only (not proxied). Names are relative to `calegion237.org`:

| Type  | Name                | Purpose                     |
| ----- | ------------------- | --------------------------- |
| TXT   | `resend._domainkey.send` | DKIM                   |
| MX    | `send.send` (priority 10) | Return path (bounces) |
| TXT   | `send.send`         | SPF (`include:amazonses.com`) |
| CNAME | `rsend.send`        | Resend return-path routing  |

`send.send` is Resend's own naming for the return-path subdomain under the sending domain; it is not a typo.

Not done: no DMARC record yet. It is optional for sending but recommended by Gmail and Yahoo.

## Environment variables

Names only. Values are in `.env` locally.

- `RESEND_SENDONLY_API_KEY`: restricted to sending mail (Resend refuses domain calls with it). This is the one
  the app uses; store it as a Cloudflare Worker secret for the contact form (#17).
- `RESEND_API_KEY`: full-access key that can manage domains. Keep it local, for admin work like the DNS setup
  above, and never deploy it with the app.
- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`: used for DNS changes. This is an account-owned token, so the
  `/user/tokens/verify` endpoint reports it as invalid; use `/accounts/<id>/tokens/verify` instead.

## Cloudflare Workers Builds

- Worker name: `legion-post237`. It must match both `name` and the `WORKER_SELF_REFERENCE` service binding in
  `wrangler.jsonc`.
- Build command: `npm ci && npm run cf:build`.
- Deploy command: `npx opennextjs-cloudflare deploy`.
- Preview command: `npx opennextjs-cloudflare upload`. Plain `wrangler versions upload` or `wrangler preview`
  need the OpenNext build output (`.open-next/`) to exist first.
- Node version: `.nvmrc` is 24. Set `NODE_VERSION=24` as a build variable if the build image ignores it.

## Portal sign-in and Supabase auth (card #23)

- **Super Admin address:** `portaladmin@calegion237.org`, forwarded by Cloudflare Email Routing to
  `calegion237@gmail.com`. If that inbox is ever lost, re-point the rule in Cloudflare (a separate login) and reset
  the password. New routing rules take several minutes to go live; a send before then bounces, and Resend then
  suppresses the address (clear it under Resend suppressions after the rule is live).
- **Supabase auth email** is sent through Resend SMTP: host `smtp.resend.com`, port 465, user `resend`, password is
  the send-only key, from `Post 237 Portal <noreply@send.calegion237.org>`. Verified 2026-12-13: a Supabase
  password-reset email to `portaladmin@` was delivered via Resend.
- **Supabase settings** (set through the Management API, 2026-12-13): `site_url` `https://calegion237.org`; redirect
  allow-list `https://calegion237.org/**` and `http://localhost:3000/**`; minimum password length 12; auth emails
  limit 30 per hour; TOTP enrollment and verification enabled; public sign-up now DISABLED (2026-12-13; the admin API still creates accounts, and the database gate in
  #24 does the blocking).
- **Plan: Free.** Leaked-password checking is not required (dropped by the owner). Configurable session
  timeout/inactivity limits are Pro-only, so they are not set; session limits will be enforced in our own code if needed.
- A temporary Supabase organization access token (`SUPABASE_ORGANIZATION_ACCESS_TOKEN`, local `.env` only) was used
  to change these settings. The project secret key cannot change project settings. Delete the token when finished.

## Database (Supabase) migrations

- Migrations live in `supabase/migrations/` and apply with `npm run db:migrate` (uses `SUPABASE_PROJECT_ID` and
  `SUPABASE_ADMIN_PASSWORD` from `.env`, via the pooler). `npm run db:test` checks the portal's access rules in a
  transaction that is rolled back, so it leaves no data. Run both against the live project only on purpose.
