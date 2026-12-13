-- Post 237 portal foundation (card #24).
-- Design: docs/ADMIN_PORTAL_REQUIREMENTS.md. Summary:
--   * Sign-in gate: an auth.users row can only be created for the bootstrap Super Admin, an Active roster member
--     with an email on file, or an admin-added user. Enforced by a trigger, so the API cannot bypass it.
--   * Roles are sets of permissions. Roles flagged requires_mfa only grant their permissions to an MFA (aal2) session.
--   * Every table has row-level security. Roster data (public.members) has NO API grants at all: it is read only
--     through logged functions or by the server with the secret key.
--   * The Super Admin cannot be deleted, disabled, renamed or demoted, by anyone, in the database.
--   * The audit log is append-only.
-- This Supabase project does not auto-grant tables to the API roles, so every grant below is explicit.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ── Reference data: permissions and roles ───────────────────────────────────────────────
create table public.permissions (
  key         text primary key,
  description text not null
);

create table public.roles (
  key          text primary key,
  name         text not null,
  description  text not null,
  requires_mfa boolean not null default false,
  assignable   boolean not null default false  -- may an admin assign it? (Super Admin is never assignable)
);

create table public.role_permissions (
  role_key       text not null references public.roles (key) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role_key, permission_key)
);

insert into public.permissions (key, description) values
  ('members.read',   'View member information (roster data)'),
  ('members.import', 'Upload the roster file and confirm imports'),
  ('users.manage',   'Add, disable and re-enable portal users'),
  ('roles.assign',   'Assign and remove roles'),
  ('audit.read',     'Read the audit log');

insert into public.roles (key, name, description, requires_mfa, assignable) values
  ('portal_admin',      'Portal Admin',      'Views member information and manages users and roles', true,  true),
  ('manage_membership', 'Manage Membership', 'Views member information and runs roster imports',     true,  true);

insert into public.role_permissions (role_key, permission_key) values
  ('portal_admin', 'members.read'), ('portal_admin', 'users.manage'),
  ('portal_admin', 'roles.assign'), ('portal_admin', 'audit.read'),
  ('manage_membership', 'members.read'), ('manage_membership', 'members.import');

-- ── Roster (member data), exactly the columns National exports ───────────────────────────────
create table public.import_runs (
  id        bigint generated always as identity primary key,
  run_at    timestamptz not null default now(),
  run_by    uuid references auth.users (id) on delete set null,
  file_name text,
  added     integer not null default 0,
  updated   integer not null default 0,
  archived  integer not null default 0,
  problems  integer not null default 0,
  details   jsonb not null default '{}'
);

create table public.members (
  member_id         text primary key check (member_id <> '' and member_id = btrim(member_id)),
  name              text not null,
  post_number       text,
  member_type       text,
  address           text,
  undeliverable     boolean not null default false,
  email             text check (email is null or (email = lower(btrim(email)) and email like '%_@_%._%')),
  phone             text,
  branch            text,
  conflict_era      text,
  continuous_years  integer,
  paid_through_year integer,
  status            text not null check (status <> '' and status = btrim(status)),
  archived_at       timestamptz,
  archived_reason   text,
  last_import_id    bigint references public.import_runs (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ── Portal accounts ─────────────────────────────────────────────────────────────────────
-- Non-roster people an admin adds by hand. reset_email is where their setup/reset links go.
create table public.admin_added_users (
  username     text primary key check (username = lower(btrim(username)) and username ~ '^[a-z0-9._-]+$'),
  display_name text not null,
  reset_email  text not null check (reset_email = lower(btrim(reset_email))),
  added_by     uuid references auth.users (id) on delete set null,
  added_at     timestamptz not null default now(),
  expires_at   timestamptz
);

-- One row per sign-in account. The login address is <username>@portal.calegion237.org (never receives mail),
-- except the Super Admin, whose real address is portaladmin@calegion237.org.
create table public.portal_users (
  auth_user_id   uuid primary key references auth.users (id) on delete cascade,
  username       text not null unique check (username = lower(btrim(username))),
  member_id      text references public.members (member_id) on delete restrict,
  display_name   text,
  is_super_admin boolean not null default false,
  disabled_at    timestamptz,
  created_at     timestamptz not null default now()
);
create unique index portal_users_one_super_admin on public.portal_users (is_super_admin) where is_super_admin;

create table public.user_roles (
  auth_user_id uuid not null references public.portal_users (auth_user_id) on delete cascade,
  role_key     text not null references public.roles (key),
  assigned_by  uuid references auth.users (id) on delete set null,
  assigned_at  timestamptz not null default now(),
  primary key (auth_user_id, role_key)
);

create table public.audit_log (
  id             bigint generated always as identity primary key,
  at             timestamptz not null default now(),
  actor          uuid,                 -- no foreign key: the log must outlive the account
  actor_username text,
  action         text not null,
  target_type    text,
  target_id      text,
  details        jsonb not null default '{}'
);
create index audit_log_at on public.audit_log (at desc);

alter table public.permissions       enable row level security;
alter table public.roles             enable row level security;
alter table public.role_permissions  enable row level security;
alter table public.import_runs       enable row level security;
alter table public.members           enable row level security;
alter table public.admin_added_users enable row level security;
alter table public.portal_users      enable row level security;
alter table public.user_roles        enable row level security;
alter table public.audit_log         enable row level security;

-- ── Helpers (private schema: not exposed through the API) ───────────────────────────────────────
create function private.bootstrap_email() returns text
language sql immutable set search_path = '' as $$ select 'portaladmin@calegion237.org'::text $$;

create function private.login_domain() returns text
language sql immutable set search_path = '' as $$ select 'portal.calegion237.org'::text $$;

-- May this account use the portal right now? Checked on every request, so losing Active status, being
-- archived, being disabled or an admin-added user expiring all end access immediately.
create function private.account_ok(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.portal_users p
    left join public.members m on m.member_id = p.member_id
    left join public.admin_added_users a on a.username = p.username and p.member_id is null
    where p.auth_user_id = uid
      and p.disabled_at is null
      and (
        p.is_super_admin
        or (m.member_id is not null and m.status = 'Active' and m.archived_at is null)
        or (a.username is not null and (a.expires_at is null or a.expires_at > now()))
      )
  )
$$;

create function private.is_mfa() returns boolean
language sql stable set search_path = '' as $$ select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2' $$;

-- Does the signed-in user hold this permission right now? Roles flagged requires_mfa count only in an aal2 session.
create function private.has_permission(perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.uid()) is not null
    and private.account_ok((select auth.uid()))
    and (
      (exists (select 1 from public.portal_users p where p.auth_user_id = (select auth.uid()) and p.is_super_admin)
        and private.is_mfa())
      or exists (
        select 1
        from public.user_roles ur
        join public.roles r on r.key = ur.role_key
        join public.role_permissions rp on rp.role_key = r.key
        where ur.auth_user_id = (select auth.uid())
          and rp.permission_key = perm
          and (not r.requires_mfa or private.is_mfa())
      )
    ), false)
$$;

create function private.log_event(p_action text, p_target_type text, p_target_id text, p_details jsonb default '{}')
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  insert into public.audit_log (actor, actor_username, action, target_type, target_id, details)
  values (uid, (select username from public.portal_users where auth_user_id = uid), p_action, p_target_type, p_target_id,
          coalesce(p_details, '{}'));
end $$;

-- ── Sign-in gate: who may have an account at all ───────────────────────────────────────────
create function private.gate_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(new.email, '')));
        uname text;
begin
  if e = private.bootstrap_email() then
    return new;
  end if;
  if e like '%@' || private.login_domain() then
    uname := split_part(e, '@', 1);
    if exists (select 1 from public.members m
               where lower(m.member_id) = uname and m.status = 'Active' and m.archived_at is null
                 and m.email is not null)
       or exists (select 1 from public.admin_added_users a
                  where a.username = uname and (a.expires_at is null or a.expires_at > now())) then
      return new;
    end if;
  end if;
  raise exception 'Sign-in is not available for this account' using errcode = '42501';
end $$;

create trigger gate_new_user before insert on auth.users
  for each row execute function private.gate_new_user();

create function private.provision_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(new.email));
        uname text;
        mid text;
        dname text;
begin
  if e = private.bootstrap_email() then
    insert into public.portal_users (auth_user_id, username, display_name, is_super_admin)
    values (new.id, 'portaladmin', 'Post Super Admin', true);
  else
    uname := split_part(e, '@', 1);
    select m.member_id, m.name into mid, dname from public.members m where lower(m.member_id) = uname;
    if mid is null then
      select a.display_name into dname from public.admin_added_users a where a.username = uname;
    end if;
    insert into public.portal_users (auth_user_id, username, member_id, display_name)
    values (new.id, uname, mid, dname);
  end if;
  insert into public.audit_log (actor, action, target_type, target_id)
  values ((select auth.uid()), 'user.created', 'user', new.id::text);
  return new;
end $$;

create trigger provision_user after insert on auth.users
  for each row execute function private.provision_user();

-- ── The Super Admin is untouchable ──────────────────────────────────────────────────────────
create function private.protect_super_admin_auth() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if lower(old.email) = private.bootstrap_email() then
      raise exception 'The Super Admin account cannot be deleted' using errcode = '42501';
    end if;
    return old;
  end if;
  if lower(old.email) = private.bootstrap_email()
     and (lower(coalesce(new.email, '')) is distinct from private.bootstrap_email()
          or (new.banned_until is not null and new.banned_until > now())
          or new.deleted_at is not null) then
    raise exception 'The Super Admin account cannot be changed or disabled' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger protect_super_admin_auth before update or delete on auth.users
  for each row execute function private.protect_super_admin_auth();

create function private.protect_super_admin_row() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.is_super_admin and new.username <> 'portaladmin' then
      raise exception 'Only portaladmin can be the Super Admin' using errcode = '42501';
    end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    if old.is_super_admin then
      raise exception 'The Super Admin cannot be deleted' using errcode = '42501';
    end if;
    return old;
  end if;
  if old.is_super_admin
     and (new.is_super_admin is distinct from true or new.disabled_at is not null
          or new.username is distinct from old.username or new.auth_user_id is distinct from old.auth_user_id) then
    raise exception 'The Super Admin cannot be demoted, disabled or renamed' using errcode = '42501';
  end if;
  if new.is_super_admin and not old.is_super_admin then
    raise exception 'No one can be promoted to Super Admin' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger protect_super_admin_row before insert or update or delete on public.portal_users
  for each row execute function private.protect_super_admin_row();

-- Roles are never assigned to the Super Admin (it already has everything) and only assignable roles can be given out.
create function private.check_role_assignment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.portal_users where auth_user_id = new.auth_user_id and is_super_admin) then
    raise exception 'The Super Admin does not take roles' using errcode = '42501';
  end if;
  if not exists (select 1 from public.roles where key = new.role_key and assignable) then
    raise exception 'That role cannot be assigned' using errcode = '42501';
  end if;
  new.assigned_by := coalesce((select auth.uid()), new.assigned_by);
  return new;
end $$;

create trigger check_role_assignment before insert on public.user_roles
  for each row execute function private.check_role_assignment();

-- ── Audit triggers and an append-only log ─────────────────────────────────────────────────
create function private.audit_user_roles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_event('role.assigned', 'user', new.auth_user_id::text, jsonb_build_object('role', new.role_key));
    return new;
  end if;
  perform private.log_event('role.removed', 'user', old.auth_user_id::text, jsonb_build_object('role', old.role_key));
  return old;
end $$;

create trigger audit_user_roles after insert or delete on public.user_roles
  for each row execute function private.audit_user_roles();

create function private.audit_portal_users() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.disabled_at is distinct from old.disabled_at then
    perform private.log_event(case when new.disabled_at is null then 'user.enabled' else 'user.disabled' end,
                              'user', new.auth_user_id::text, '{}');
  end if;
  return new;
end $$;

create trigger audit_portal_users after update on public.portal_users
  for each row execute function private.audit_portal_users();

create function private.audit_admin_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_event('adminuser.added', 'admin_added_user', new.username, '{}');
    return new;
  end if;
  perform private.log_event('adminuser.removed', 'admin_added_user', old.username, '{}');
  return old;
end $$;

create trigger audit_admin_added after insert or delete on public.admin_added_users
  for each row execute function private.audit_admin_added();

create function private.audit_log_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'The audit log is append-only' using errcode = '42501';
end $$;

create trigger audit_log_no_change before update or delete on public.audit_log
  for each row execute function private.audit_log_append_only();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function private.audit_log_append_only();

-- ── Row-level security policies ────────────────────────────────────────────────────────────
-- public.members has no policies and no grants for API roles: it is not readable through the API at all.

create policy portal_users_select on public.portal_users for select to authenticated
  using ((auth_user_id = (select auth.uid()) and private.account_ok((select auth.uid())))
         or private.has_permission('users.manage'));
create policy portal_users_update on public.portal_users for update to authenticated
  using (private.has_permission('users.manage')) with check (private.has_permission('users.manage'));

create policy permissions_select on public.permissions for select to authenticated
  using (private.has_permission('users.manage'));
create policy roles_select on public.roles for select to authenticated
  using (private.has_permission('users.manage'));
create policy role_permissions_select on public.role_permissions for select to authenticated
  using (private.has_permission('users.manage'));

create policy user_roles_select on public.user_roles for select to authenticated
  using (private.has_permission('users.manage'));
create policy user_roles_insert on public.user_roles for insert to authenticated
  with check (private.has_permission('roles.assign'));
create policy user_roles_delete on public.user_roles for delete to authenticated
  using (private.has_permission('roles.assign'));

create policy admin_added_select on public.admin_added_users for select to authenticated
  using (private.has_permission('users.manage'));
create policy admin_added_insert on public.admin_added_users for insert to authenticated
  with check (private.has_permission('users.manage'));
create policy admin_added_update on public.admin_added_users for update to authenticated
  using (private.has_permission('users.manage')) with check (private.has_permission('users.manage'));
create policy admin_added_delete on public.admin_added_users for delete to authenticated
  using (private.has_permission('users.manage'));

create policy audit_log_select on public.audit_log for select to authenticated
  using (private.has_permission('audit.read'));
create policy import_runs_select on public.import_runs for select to authenticated
  using (private.has_permission('members.read'));

-- ── Functions the app calls ──────────────────────────────────────────────────────────────────
-- What can the signed-in user do? Safe for any signed-in account; reveals nothing about anyone else.
create function public.my_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_build_object(
      'username', p.username,
      'display_name', p.display_name,
      'is_super_admin', p.is_super_admin,
      'active', private.account_ok(p.auth_user_id),
      'mfa', private.is_mfa(),
      'roles', coalesce((select jsonb_agg(ur.role_key order by ur.role_key) from public.user_roles ur
                         where ur.auth_user_id = p.auth_user_id), '[]'::jsonb),
      'permissions', coalesce((select jsonb_agg(pm.key order by pm.key) from public.permissions pm
                                where private.has_permission(pm.key)), '[]'::jsonb))
    from public.portal_users p
    where p.auth_user_id = (select auth.uid())
  ), jsonb_build_object('active', false))
$$;

-- Read one member's record. Needs members.read and an MFA session; the view is written to the audit log.
create function public.get_member(p_member_id text) returns public.members
language plpgsql security definer set search_path = '' as $$
declare r public.members;
begin
  if not private.has_permission('members.read') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  select * into r from public.members where member_id = p_member_id;
  if found then
    perform private.log_event('member.viewed', 'member', p_member_id, '{}');
  end if;
  return r;
end $$;

-- ── Grants (explicit; this project does not auto-grant) ─────────────────────────────────────────
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant select on public.portal_users, public.permissions, public.roles, public.role_permissions,
                public.user_roles, public.admin_added_users, public.audit_log, public.import_runs to authenticated;
grant update (disabled_at) on public.portal_users to authenticated;
grant insert, delete on public.user_roles to authenticated;
grant insert, update, delete on public.admin_added_users to authenticated;

grant execute on function private.account_ok(uuid), private.is_mfa(), private.has_permission(text) to authenticated;
grant execute on function public.my_access(), public.get_member(text) to authenticated;

-- The server (secret key) does everything the app needs; RLS does not apply to it.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;
