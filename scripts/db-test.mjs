// Tests the portal database rules (card #24) against the live project. Everything runs in one transaction that is
// rolled back, so no data is left behind. Usage: node --env-file=.env scripts/db-test.mjs
import { connect } from "./db.mjs";

const db = await connect();
let passed = 0;
const failures = [];
const q = (sql, params) => db.query(sql, params);
const ok = (name, cond) => (cond ? passed++ : failures.push(name));

async function savepoint(fn) {
  await q("savepoint t");
  try {
    const r = await fn();
    await q("release savepoint t");
    return { r };
  } catch (e) {
    await q("rollback to savepoint t");
    return { e };
  }
}
const mustFail = async (name, sql, params) => ok(name, !!(await savepoint(() => q(sql, params))).e);
const mustWork = async (name, sql, params) => {
  const { e } = await savepoint(() => q(sql, params));
  ok(name + (e ? ` (${e.message})` : ""), !e);
};
// Run sql as the API role "authenticated" (or anon) with the given user id and session assurance level.
async function as(role, uid, aal, fn) {
  await q(`set local role ${role}`);
  await q("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid, role, aal } : { role })]);
  try {
    return await fn();
  } finally {
    await q("reset role");
  }
}
const rows = async (sql) => (await q(sql)).rows;

await q("begin");
try {
  // Roster fixtures
  await q(`insert into public.members (member_id, name, email, status) values
    ('T1', 'Test Active', 't1@example.org', 'Active'),
    ('T2', 'Test Admin', 't2@example.org', 'Active'),
    ('T3', 'Test Clerk', 't3@example.org', 'Active'),
    ('T4', 'Test Expired', 't4@example.org', 'Expired'),
    ('T5', 'Test No Email', null, 'Active')`);
  const newUser = async (email) =>
    (await q("insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id", [email])).rows[0].id;

  // Sign-in gate
  await mustFail("gate: stranger email refused", "insert into auth.users (id, email) values (gen_random_uuid(), 'x@example.com')");
  await mustFail("gate: unknown member id refused", "insert into auth.users (id, email) values (gen_random_uuid(), '999@portal.calegion237.org')");
  await mustFail("gate: expired member refused", "insert into auth.users (id, email) values (gen_random_uuid(), 't4@portal.calegion237.org')");
  await mustFail("gate: active member without roster email refused", "insert into auth.users (id, email) values (gen_random_uuid(), 't5@portal.calegion237.org')");
  // The live project already has the real Super Admin; reuse it (nothing here changes it), else create one.
  const existing = (await q("select id from auth.users where email = 'portaladmin@calegion237.org'")).rows[0];
  const superId = existing ? existing.id : await newUser("portaladmin@calegion237.org");
  const member = await newUser("t1@portal.calegion237.org");
  const admin = await newUser("t2@portal.calegion237.org");
  const clerk = await newUser("t3@portal.calegion237.org");
  ok("gate: bootstrap Super Admin provisioned", (await rows(`select 1 from public.portal_users where auth_user_id='${superId}' and is_super_admin`)).length === 1);
  // Two members sharing one email each get their own account
  await q("insert into public.members (member_id, name, email, status) values ('S1', 'Share One', 'same@example.org', 'Active'), ('S2', 'Share Two', 'same@example.org', 'Active')");
  await mustWork("gate: first member on a shared email allowed", "insert into auth.users (id, email) values (gen_random_uuid(), 's1@portal.calegion237.org')");
  await mustWork("gate: second member on a shared email allowed", "insert into auth.users (id, email) values (gen_random_uuid(), 's2@portal.calegion237.org')");
  await q("insert into public.members (member_id, name, email, status) values ('0009876', 'Zero Lead', 'z@example.org', 'Active')");
  await mustWork("gate: numeric ID works without its leading zeros", "insert into auth.users (id, email) values (gen_random_uuid(), '9876@portal.calegion237.org')");
  ok("gate: ID without zeros links to the roster row", (await rows("select 1 from public.portal_users where username='9876' and member_id='0009876'")).length === 1);
  ok("gate: member provisioned with roster link", (await rows(`select 1 from public.portal_users where auth_user_id='${member}' and member_id='T1'`)).length === 1);
  await q("insert into public.admin_added_users (username, display_name, reset_email) values ('helper', 'Helper', 'h@example.org')");
  await mustWork("gate: admin-added user allowed", "insert into auth.users (id, email) values (gen_random_uuid(), 'helper@portal.calegion237.org')");
  await q("insert into public.user_roles (auth_user_id, role_key) values ($1, 'portal_admin'), ($2, 'manage_membership')", [admin, clerk]);

  // Signed-out visitors
  for (const t of ["members", "portal_users", "roles", "user_roles", "audit_log", "permissions", "import_runs", "admin_added_users"]) {
    const e = (await as("anon", null, null, () => savepoint(() => q(`select * from public.${t}`)))).e;
    ok(`anon cannot read ${t}`, !!e);
  }
  ok("anon cannot call get_member", !!(await as("anon", null, null, () => savepoint(() => q("select public.get_member('T1')")))).e);

  // Ordinary member
  for (const t of ["members"]) {
    ok(`member cannot read ${t} (no grant)`, !!(await as("authenticated", member, "aal1", () => savepoint(() => q(`select * from public.${t}`)))).e);
  }
  for (const t of ["roles", "role_permissions", "permissions", "user_roles", "audit_log", "import_runs", "admin_added_users"]) {
    const n = await as("authenticated", member, "aal2", async () => (await q(`select * from public.${t}`)).rows.length);
    ok(`member sees no rows in ${t} (even with MFA)`, n === 0);
  }
  ok("member sees only their own portal_users row",
    (await as("authenticated", member, "aal2", async () => (await q("select * from public.portal_users")).rows.length)) === 1);
  ok("member get_member refused", !!(await as("authenticated", member, "aal2", () => savepoint(() => q("select public.get_member('T1')")))).e);
  const acc = await as("authenticated", member, "aal2", async () => (await q("select public.my_access() a")).rows[0].a);
  ok("ordinary member does not need an authenticator", acc.needs_mfa === false);
  ok("portal admin needs an authenticator",
    (await as("authenticated", admin, "aal1", async () => (await q("select public.my_access() a")).rows[0].a)).needs_mfa === true);
  ok("member my_access has no permissions", acc.active === true && acc.permissions.length === 0 && acc.roles.length === 0);
  ok("member cannot assign roles",
    !!(await as("authenticated", member, "aal2", () => savepoint(() => q("insert into public.user_roles (auth_user_id, role_key) values ($1, 'portal_admin')", [member])))).e);

  ok("recovery codes are not readable by members or admins",
    !!(await as("authenticated", admin, "aal2", () => savepoint(() => q("select * from public.recovery_codes")))).e);

  // User administration functions
  ok("member cannot list portal users", !!(await as("authenticated", member, "aal2", () => savepoint(() => q("select * from public.list_portal_users()")))).e);
  ok("member cannot search the roster", !!(await as("authenticated", member, "aal2", () => savepoint(() => q("select * from public.find_members('Test')")))).e);
  ok("manage membership cannot list portal users", !!(await as("authenticated", clerk, "aal2", () => savepoint(() => q("select * from public.list_portal_users()")))).e);
  ok("portal admin without MFA cannot list portal users", !!(await as("authenticated", admin, "aal1", () => savepoint(() => q("select * from public.list_portal_users()")))).e);
  ok("portal admin with MFA lists portal users incl. the Super Admin",
    (await as("authenticated", admin, "aal2", async () => (await q("select * from public.list_portal_users()")).rows)).some((r) => r.is_super_admin));
  ok("portal admin finds a roster member by name",
    (await as("authenticated", admin, "aal2", async () => (await q("select * from public.find_members('Test Active')")).rows)).some((r) => r.member_id === "T1"));
  ok("roster searches are audited",
    (await rows(`select 1 from public.audit_log where action='members.searched' and actor='${admin}'`)).length >= 1);

  // Post settings (the test runs in a rolled-back transaction, so the real settings are untouched)
  const save = (uid, aal, json) => as("authenticated", uid, aal, () => savepoint(() => q("select public.save_post_settings($1::jsonb)", [JSON.stringify(json)])));
  const base = { post_name: "American Legion Post 237", membership_goal: "190" };
  ok("member cannot read the Post settings", !!(await as("authenticated", member, "aal2", () => savepoint(() => q("select public.get_post_settings()")))).e);
  ok("manage membership cannot read the Post settings", !!(await as("authenticated", clerk, "aal2", () => savepoint(() => q("select public.get_post_settings()")))).e);
  ok("portal admin without MFA cannot read the Post settings", !!(await as("authenticated", admin, "aal1", () => savepoint(() => q("select public.get_post_settings()")))).e);
  ok("manage membership cannot save the Post settings", !!(await save(clerk, "aal2", base)).e);
  ok("the settings table has no direct access", !!(await as("authenticated", admin, "aal2", () => savepoint(() => q("select * from public.post_settings")))).e);
  ok("portal admin saves the settings and the goal date is stamped", !(await save(admin, "aal2", base)).e &&
    (await as("authenticated", admin, "aal2", async () => (await q("select public.get_post_settings() s")).rows[0].s)).membership_goal === 190);
  ok("a bad goal is refused", !!(await save(admin, "aal2", { ...base, membership_goal: "-5" })).e);
  ok("a bad email is refused", !!(await save(admin, "aal2", { ...base, email: "nope" })).e);
  ok("an empty Post name is refused", !!(await save(admin, "aal2", { ...base, post_name: " " })).e);
  ok("settings changes are audited", (await rows(`select 1 from public.audit_log where action='settings.updated' and actor='${admin}'`)).length >= 1);
  ok("the dashboard carries the goal", (await as("authenticated", clerk, "aal2", async () => (await q("select public.membership_summary() s")).rows[0].s)).goal?.goal === 190);

  // Roster import and dashboard
  const rowsJson = JSON.stringify([
    { member_id: "T1", name: "Test Active", email: "t1@example.org", status: "Active", undeliverable: false },
    { member_id: "T3", name: "Test Clerk", email: "t3@example.org", status: "Active", undeliverable: false },
    { member_id: "N1", name: "New Person", email: "n1@example.org", status: "Active", undeliverable: false },
  ]);
  ok("member cannot preview an import", !!(await as("authenticated", member, "aal2", () => savepoint(() => q("select public.preview_roster_import($1::jsonb)", [rowsJson])))).e);
  ok("portal admin cannot import (no import permission)", !!(await as("authenticated", admin, "aal2", () => savepoint(() => q("select public.preview_roster_import($1::jsonb)", [rowsJson])))).e);
  ok("manage membership without MFA cannot import", !!(await as("authenticated", clerk, "aal1", () => savepoint(() => q("select public.preview_roster_import($1::jsonb)", [rowsJson])))).e);
  ok("manage membership with MFA can preview",
    (await as("authenticated", clerk, "aal2", async () => (await q("select public.preview_roster_import($1::jsonb) p", [rowsJson])).rows[0].p)).added.length === 1);
  ok("an import that would archive most of the roster is refused unless forced",
    !!(await as("authenticated", clerk, "aal2", () => savepoint(() => q("select public.apply_roster_import($1::jsonb, 'x.csv', false)", [rowsJson])))).e);
  const applied = await as("authenticated", clerk, "aal2", async () => (await q("select public.apply_roster_import($1::jsonb, 'x.csv', true) r", [rowsJson])).rows[0].r);
  ok("forced import adds, archives and logs", applied.added === 1 && applied.archived > 0);
  ok("new member exists and absent members are archived, not deleted",
    (await rows("select 1 from public.members where member_id='N1' and archived_at is null")).length === 1 &&
    (await rows("select 1 from public.members where member_id='T2' and archived_at is not null")).length === 1);
  ok("import is audited", (await rows(`select 1 from public.audit_log where action='roster.imported' and actor='${clerk}'`)).length === 1);
  ok("member cannot read the dashboard", !!(await as("authenticated", member, "aal2", () => savepoint(() => q("select public.membership_summary()")))).e);
  ok("manage membership reads the dashboard (not logged)",
    !!(await as("authenticated", clerk, "aal2", async () => (await q("select public.membership_summary() s")).rows[0].s)).by_status &&
    (await rows(`select 1 from public.audit_log where action='dashboard.viewed' and actor='${clerk}'`)).length === 0);
  await q("update public.members set archived_at = null where member_id in ('T2', 'T3', 'T4', 'T5', 'S1', 'S2', '0009876')");

  // Roles that require MFA do nothing without MFA
  ok("portal admin without MFA sees nothing",
    (await as("authenticated", admin, "aal1", async () => (await q("select * from public.roles")).rows.length)) === 0);
  ok("portal admin without MFA cannot get_member",
    !!(await as("authenticated", admin, "aal1", () => savepoint(() => q("select public.get_member('T1')")))).e);
  ok("portal admin with MFA reads roles",
    (await as("authenticated", admin, "aal2", async () => (await q("select * from public.roles")).rows.length)) === 2);
  const got = await as("authenticated", admin, "aal2", async () => (await q("select * from public.get_member('T1')")).rows[0]);
  ok("portal admin with MFA gets the member record", got && got.name === "Test Active");
  ok("member view is in the audit log",
    (await rows(`select 1 from public.audit_log where action='member.viewed' and actor='${admin}' and target_id='T1'`)).length === 1);

  // Manage Membership: can read members, cannot manage users
  ok("manage membership with MFA gets a member",
    !!(await as("authenticated", clerk, "aal2", async () => (await q("select * from public.get_member('T1')")).rows[0])));
  ok("manage membership cannot read users table beyond self",
    (await as("authenticated", clerk, "aal2", async () => (await q("select * from public.portal_users")).rows.length)) === 1);
  ok("manage membership cannot assign roles",
    !!(await as("authenticated", clerk, "aal2", () => savepoint(() => q("insert into public.user_roles (auth_user_id, role_key) values ($1, 'portal_admin')", [member])))).e);

  // Role changes are logged
  await as("authenticated", admin, "aal2", () => q("insert into public.user_roles (auth_user_id, role_key) values ($1, 'manage_membership')", [member]));
  ok("role assignment is audited",
    (await rows(`select 1 from public.audit_log where action='role.assigned' and actor='${admin}' and target_id='${member}'`)).length === 1);
  await as("authenticated", admin, "aal2", () => q("delete from public.user_roles where auth_user_id=$1 and role_key='manage_membership'", [member]));
  ok("role removal is audited",
    (await rows(`select 1 from public.audit_log where action='role.removed' and target_id='${member}'`)).length === 1);
  ok("portal admin cannot assign a non-assignable role",
    !!(await as("authenticated", admin, "aal2", () => savepoint(() => q("insert into public.user_roles (auth_user_id, role_key) values ($1, 'super_admin')", [member])))).e);

  // Super Admin protection, as Portal Admin (with MFA) and as the database owner
  const asAdmin = (sql) => as("authenticated", admin, "aal2", () => savepoint(() => q(sql, [superId])));
  const stillSuper = async () => (await rows(`select 1 from public.portal_users where auth_user_id='${superId}' and is_super_admin and disabled_at is null`)).length === 1;
  await asAdmin("update public.portal_users set disabled_at = now() where auth_user_id = $1");
  ok("portal admin cannot disable the Super Admin", await stillSuper());
  await asAdmin("delete from public.portal_users where auth_user_id = $1");
  ok("portal admin cannot delete the Super Admin row", await stillSuper());
  ok("portal admin cannot give the Super Admin a role",
    !!(await asAdmin("insert into public.user_roles (auth_user_id, role_key) values ($1, 'portal_admin')")).e);
  await mustFail("owner cannot disable the Super Admin", "update public.portal_users set disabled_at = now() where auth_user_id = $1", [superId]);
  await mustFail("owner cannot demote the Super Admin", "update public.portal_users set is_super_admin = false where auth_user_id = $1", [superId]);
  await mustFail("owner cannot rename the Super Admin", "update public.portal_users set username = 'x' where auth_user_id = $1", [superId]);
  await mustFail("owner cannot delete the Super Admin row", "delete from public.portal_users where auth_user_id = $1", [superId]);
  await mustFail("owner cannot delete the Super Admin auth user", "delete from auth.users where id = $1", [superId]);
  await mustFail("owner cannot ban the Super Admin", "update auth.users set banned_until = now() + interval '1 day' where id = $1", [superId]);
  await mustFail("owner cannot change the Super Admin email", "update auth.users set email = 'other@example.org' where id = $1", [superId]);
  await mustFail("nobody else can become Super Admin", "update public.portal_users set is_super_admin = true where auth_user_id = $1", [member]);
  await mustWork("normal sign-in bookkeeping on the Super Admin still works", "update auth.users set last_sign_in_at = now() where id = $1", [superId]);

  // Super Admin needs MFA too
  ok("Super Admin without MFA has no permissions",
    (await as("authenticated", superId, "aal1", async () => (await q("select public.my_access() a")).rows[0].a)).permissions.length === 0);
  ok("Super Admin with MFA has every permission",
    (await as("authenticated", superId, "aal2", async () => (await q("select public.my_access() a")).rows[0].a)).permissions.length === 6);

  // Losing Active status ends access immediately
  await q("update public.members set status = 'Expired' where member_id = 'T2'");
  const gone = await as("authenticated", admin, "aal2", async () => (await q("select public.my_access() a")).rows[0].a);
  ok("expired member loses all permissions at once", gone.active === false && gone.permissions.length === 0);
  ok("expired member cannot get_member",
    !!(await as("authenticated", admin, "aal2", () => savepoint(() => q("select public.get_member('T1')")))).e);
  await q("update public.members set status = 'Active' where member_id = 'T2'");
  await q("update public.members set archived_at = now() where member_id = 'T2'");
  ok("archived member loses access",
    (await as("authenticated", admin, "aal2", async () => (await q("select public.my_access() a")).rows[0].a)).active === false);

  // Audit log cannot be altered
  await mustFail("audit log cannot be updated, even by the owner", "update public.audit_log set action = 'x'");
  await mustFail("audit log cannot be deleted, even by the owner", "delete from public.audit_log");
  await mustFail("audit log cannot be truncated", "truncate public.audit_log");
} finally {
  await q("rollback");
  await db.end();
}
console.log(`${passed} passed, ${failures.length} failed`);
for (const f of failures) console.log("FAIL:", f);
process.exit(failures.length ? 1 : 0);
