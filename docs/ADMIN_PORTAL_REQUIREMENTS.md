# Post 237 member and admin portal: requirements (DRAFT for owner approval)

Status: draft, written 2026-12-13; open questions 1-3 decided the same day. Nothing here is built. Supersedes the feature-list cards #16-#22; the board is
to be rebuilt from this document once approved.

## 1. Purpose

Give the Post a private portal where authorized members sign in to run the Post's operations and manage the
public website's content. The public website stays as it is: no sign-up form, no contact form, `mailto:` links.

## 2. Who signs in, and how

### 2.1 Bootstrap Super Admin
- One account: `portaladmin@calegion237.org`. Full permissions, including user administration.
- It can never be deleted, disabled or demoted. The database enforces this, not just the screens.
- Signs in with email and password. Authenticator-app verification (TOTP) is mandatory.
- Created without a password; the owner sets it through a reset link so no one else ever sees it.
- The address is a Cloudflare Email Routing alias forwarding to `calegion237@gmail.com`. If that inbox is lost,
  re-point the alias in Cloudflare (a separate login), then reset the password.
- Its password and sign-in emails are sent through the verified Resend domain (`send.calegion237.org`; see
  `email-and-dns.md`), not Supabase's built-in mailer.

### 2.2 Everyone else
- **There is no sign-up form.** An account can exist only if the person is:
  1. a member on the roster with status `Active` and an email on their roster record, or
  2. added directly by an admin in the portal (given a username the admin chooses).
- **The username is the Member ID** (printed on the national membership card). Sign-in is Member ID + password.
- **Hidden login identity.** Supabase Auth identifies accounts by email, and roster emails are not unique, so each
  account gets an internal login address such as `<memberid>@portal.calegion237.org`. Members never see it. It
  must never receive mail: Supabase must not send to it, and the portal subdomain has no mail records. The real
  email stays on the roster record, so a roster email change never touches the login.
- **First password and resets** go by emailed link to **the email on that member's roster record**, sent by our own
  server through Resend. The requester cannot choose where the link goes, so knowing someone's Member ID does not
  let them in. Members sharing one address each sign in with their own ID; whoever controls that inbox can set
  either password. That is accepted for now; the Adjutant can give each member their own address.
- **No account guessing.** The screens answer the same way whether or not an ID exists or has an email. Sign-in
  and reset requests are rate-limited, with lockout after repeated failures. Minimum password length is enforced;
  checking against known leaked passwords is wanted if the Supabase plan supports it (to confirm).
- Members without an email on the roster cannot set a password or sign in. They ask the Adjutant to add it.
- Access is checked on every sign-in and on every data request, so a member who becomes Expired or Deceased,
  or is removed by an admin, loses access immediately, not at their next sign-in.
- The rule is enforced in the database, so it cannot be bypassed by calling the API directly.

### 2.3 Authenticator app (MFA) by role
- Authenticator-app (TOTP) verification is **required for the Super Admin** from day one.
- Later, each role or permission can be marked "requires MFA". Anyone holding such a role must enroll an
  authenticator app, and only an MFA-verified session can use those features. Less sensitive features need only a
  password. This lets less sensitive features ship first without lowering the bar for the sensitive ones.
- Which features and roles require MFA is decided per office in Phase 3. Likely: roster upload, finance, user and
  role administration, and anything that exports member data.

## 3. Roster import

- Source: the Post's `RosterData.csv` (national membership export). Columns today: Member ID, Name,
  Post/Squadron Number, Type, Address, Undeliverable, Email, PhoneNumber, Branch, Conflict/War Era,
  Continuous Years, Paid Through Year, Member Status.
- The Adjutant (and Super Admin) upload the file periodically. Records match on **Member ID**:
  - ID not in the portal: **add**.
  - ID in the portal: **update** changed fields.
  - ID in the portal but absent from the file: **archive** (never delete).
- Every upload shows a **preview first**: counts of adds, updates, archives and problems, and what changed per
  member. Nothing is saved until the Adjutant confirms.
- Clean-up on import: trim whitespace (the file has `Expired ` with a trailing space), normalize email case,
  reject malformed emails and report them, reject duplicate Member IDs in one file.
- Each import is recorded: who, when, file name, counts. The CSV itself is not kept in the repo or on a server.
- Roster facts as of 2026-12-13 (204 rows): 177 Active, 22 Expired, 5 Deceased; 56 blank emails, 45 of them on
  Active members; one email address shared by more than one member. `Member Status` is the access test: in this
  file every Active member is paid through 2026 or later and every Expired member through 2025, so the two agree.

## 4. Roles and permissions

- Permissions are the building block; roles are named sets of permissions, so new roles need no redesign.
- Roles belong to offices or duties, not people, and are reassigned when people change.
- **Phase 1 roles:**
  - **Super Admin:** the bootstrap `portaladmin@` account. Everything, including users and roles. Cannot be removed.
  - **Portal Admin:** assignable. Can view member information. Whether it can also manage users and roles is to
    be confirmed (section 8).
  - **Manage Membership:** assignable. Can view member information and run roster imports (the Adjutant's job).
  - **Member:** any signed-in Active member. Sees no member information at all, only their own account page.
- **Only Super Admin, Portal Admin and Manage Membership can view any member information.** Every other role,
  now or later, gets no access to it unless explicitly granted.
- Both member-viewing roles require MFA (section 2.3).
- Later roles by office: Commander, Adjutant, Finance Officer, Chaplain, Public Affairs Officer, General Member.
  What each can see and do is decided per office, not assumed.
- Another Super Admin role is possible later; not needed now.

## 5. Data protection

The roster holds names, home addresses, phone numbers, emails, branch, service era and dues status for about
200 veterans. It is treated as sensitive. There is no Department or National rule about where it may be stored;
the standard is simply to follow best practice.

- **Store every roster column** as exported from National (Member ID, Name, Post/Squadron Number, Type, Address,
  Undeliverable, Email, PhoneNumber, Branch, Conflict/War Era, Continuous Years, Paid Through Year, Member Status).
- **Least privilege:** only Super Admin, Portal Admin and Manage Membership can read the roster. Enforced by
  row-level security in the database, so a mistake in a screen cannot expose data.
- **MFA** for every role that can read member data.
- **Roster tables are not reachable by the public or by ordinary members** through any API, with no exceptions.
- **The Supabase secret key never leaves the server.** It is never in browser code, the repo or logs.
- **Encryption:** data is encrypted in transit (HTTPS) and at rest (Supabase default).
- **Audit log:** who signed in, who viewed or exported member data, role changes, imports, content edits. Viewing
  a member record is logged, not just changing it.
- **No personal data in logs, error reports, screenshots, issues or the repo.** `.local_notes/` is git-ignored and
  must stay that way; the roster CSV is never committed.
- **Sessions expire**, and sensitive screens ask again after a period of inactivity.
- **Exports** are limited to the roles above, logged, and kept to the minimum needed.
- **Backups** are enabled and treated as sensitive too; who can restore one is decided with the Post.
- **Departing officers lose access** when their role is reassigned; archived members cannot sign in.
- The public privacy notice must be updated before the portal collects or stores anything about visitors.

## 6. Build phases

1. **Foundation:** database and security rules, Member ID + password sign-in with emailed setup and reset, mandatory TOTP for the Super Admin, the sign-in gate, user and
   role administration, audit log, empty `/admin` home. Includes the infrastructure steps in section 7.
2. **Roster import and membership dashboard:** upload, preview, confirm, archive, import history; then the
   first feature, a membership dashboard (below).
3. **Roles by office:** define what each office can see and do, with the officers themselves.
4. **Website content editing:** events, programs, officers, with draft / preview / publish.
5. **Operations modules**, in the order the officers ask for them: giving and finance (Stripe, after Finance
   Officer approval), contacts, volunteers, store.

### Membership dashboard (first feature)
Visible only to Super Admin, Portal Admin and Manage Membership. Shows the current state of the membership at a
glance, from the latest roster import: totals by status (Active, Expired, Deceased), by membership type, branch
and conflict/war era; dues paid-through year and members expiring soon; Active members with no email (cannot sign
in) or marked undeliverable; the shared-email list; and what changed in the last import (added, updated,
archived). Counts first; drilling into individual member records is gated the same way and logged.

Old cards: #16 becomes phases 1, 3 and 4; #17 (contact form) is deferred; #18-#22 fold into phase 5.

## 7. Setup to do before Phase 1

- Cloudflare Email Routing: create `portaladmin@calegion237.org` forwarding to `calegion237@gmail.com`.
- Supabase: custom SMTP via Resend; session and rate-limit settings; confirm the project is Post-owned.
- Supabase dashboard: review the sign-up setting once the sign-in gate is in place.

## 8. Open questions

Decided: Member ID as username; password sign-in with setup and reset by emailed link to the roster address;
hidden internal login address; MFA for the Super Admin now and for roles that can read member data; shared roster
addresses accepted; two assignable roles (Portal Admin, Manage Membership) are the only ones that can view member
information; every roster column is stored; the first feature is the membership dashboard; no Department or
National storage rules known.

1. ~~Portal Admin's powers~~ **Decided:** Portal Admin can view member information and manage users and assign
   roles, but can never change, disable or remove the Super Admin.
2. ~~MFA for both member-viewing roles~~ **Decided:** required for Portal Admin and Manage Membership.
3. ~~Retention~~ **Decided:** archived and deceased records are kept, flagged and hidden from normal views, and never
   deleted automatically. Only the Super Admin can purge them, as a deliberate, logged action.
4. **Admin-added users:** may an admin add a non-roster person (a contractor or helper)? For how long?
5. **Leaked-password check:** is it available on the Supabase plan the Post will use, and who pays for the plan?
6. **Backups:** who at the Post may request a restore?
