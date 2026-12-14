-- Post general settings: one row of facts that rarely change, plus the yearly membership goal.
-- Only people holding settings.manage (Portal Admin; the Super Admin always has every permission) can read or change it.

insert into public.permissions (key, description) values
  ('settings.manage', 'View and change the Post general settings');
insert into public.role_permissions (role_key, permission_key) values ('portal_admin', 'settings.manage');

create table public.post_settings (
  id               smallint primary key default 1 check (id = 1),
  post_name        text not null default 'American Legion Post 237',
  post_number      text not null default '237',
  department       text not null default '',
  street           text not null default '',
  mailing_address  text not null default '',
  city             text not null default '',
  state            text not null default '',
  zip              text not null default '',
  phone            text not null default '',
  email            text not null default '',
  website          text not null default '',
  meeting_info     text not null default '',
  notes            text not null default '',
  membership_goal  integer check (membership_goal is null or membership_goal between 1 and 100000),
  goal_set_at      timestamptz,
  updated_at       timestamptz not null default now(),
  updated_by       uuid references auth.users (id) on delete set null
);
insert into public.post_settings (id) values (1);
alter table public.post_settings enable row level security;
-- No policies and no grants: reached only through the two functions below.
revoke all on public.post_settings from anon, authenticated;

create function public.get_post_settings() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_permission('settings.manage') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  return (select to_jsonb(s) - 'updated_by' - 'id' from public.post_settings s where id = 1);
end $$;

create function public.save_post_settings(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  prev public.post_settings;
  g integer;
  k text;
  changed text[] := '{}';
  fields text[] := array['post_name','post_number','department','street','mailing_address','city','state','zip',
                       'phone','email','website','meeting_info','notes'];
  v text;
  maxlen integer;
begin
  if not private.has_permission('settings.manage') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  select * into prev from public.post_settings where id = 1 for update;

  foreach k in array fields loop
    v := btrim(coalesce(p ->> k, ''));
    maxlen := case when k in ('notes', 'meeting_info') then 2000 else 200 end;
    if length(v) > maxlen then
      raise exception '% is too long', k using errcode = '22023';
    end if;
  end loop;
  if btrim(coalesce(p ->> 'post_name', '')) = '' then
    raise exception 'The Post name cannot be empty' using errcode = '22023';
  end if;
  if btrim(coalesce(p ->> 'email', '')) <> '' and btrim(p ->> 'email') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That email address does not look right' using errcode = '22023';
  end if;

  if nullif(btrim(coalesce(p ->> 'membership_goal', '')), '') is null then
    g := null;
  elsif btrim(p ->> 'membership_goal') !~ '^[0-9]{1,6}$' or (btrim(p ->> 'membership_goal'))::int not between 1 and 100000 then
    raise exception 'The membership goal must be a whole number above zero' using errcode = '22023';
  else
    g := (btrim(p ->> 'membership_goal'))::int;
  end if;

  update public.post_settings set
    post_name = btrim(p ->> 'post_name'),
    post_number = btrim(coalesce(p ->> 'post_number', '')),
    department = btrim(coalesce(p ->> 'department', '')),
    street = btrim(coalesce(p ->> 'street', '')),
    mailing_address = btrim(coalesce(p ->> 'mailing_address', '')),
    city = btrim(coalesce(p ->> 'city', '')),
    state = btrim(coalesce(p ->> 'state', '')),
    zip = btrim(coalesce(p ->> 'zip', '')),
    phone = btrim(coalesce(p ->> 'phone', '')),
    email = btrim(coalesce(p ->> 'email', '')),
    website = btrim(coalesce(p ->> 'website', '')),
    meeting_info = btrim(coalesce(p ->> 'meeting_info', '')),
    notes = btrim(coalesce(p ->> 'notes', '')),
    membership_goal = g,
    goal_set_at = case when g is distinct from prev.membership_goal then now() else prev.goal_set_at end,
    updated_at = now(),
    updated_by = (select auth.uid())
  where id = 1;

  select array_agg(key order by key) into changed
  from jsonb_each_text(to_jsonb(prev) - 'id' - 'updated_at' - 'updated_by' - 'goal_set_at') o
  join jsonb_each_text((select to_jsonb(s) from public.post_settings s where id = 1)) n using (key)
  where o.value is distinct from n.value;
  if changed is not null then
    perform private.log_event('settings.updated', 'settings', null,
      jsonb_build_object('fields', to_jsonb(changed),
                         'goal_from', prev.membership_goal, 'goal_to', g));
  end if;
end $$;

revoke all on function public.get_post_settings(), public.save_post_settings(jsonb) from public, anon;
grant execute on function public.get_post_settings(), public.save_post_settings(jsonb) to authenticated;

-- The dashboard also returns the membership goal (read here, so viewers need not hold settings.manage).
create or replace function public.membership_summary() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y int := extract(year from now());
begin
  if not private.has_permission('members.read') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'year', y,
    'by_status', (select coalesce(jsonb_agg(jsonb_build_object('label', status, 'n', n) order by n desc), '[]')
                  from (select status, count(*)::int n from public.members where archived_at is null group by 1) s),
    'archived', (select count(*)::int from public.members where archived_at is not null),
    'by_type', (select coalesce(jsonb_agg(jsonb_build_object('label', l, 'status', status, 'n', n)), '[]')
                from (select coalesce(nullif(member_type, ''), 'Unknown') as l, status, count(*)::int n from public.members where archived_at is null group by 1, 2) s),
    'by_branch', (select coalesce(jsonb_agg(jsonb_build_object('label', l, 'status', status, 'n', n)), '[]')
                from (select coalesce(nullif(branch, ''), 'Unknown') as l, status, count(*)::int n from public.members where archived_at is null group by 1, 2) s),
    'by_era', (select coalesce(jsonb_agg(jsonb_build_object('label', l, 'status', status, 'n', n)), '[]')
                from (select coalesce(nullif(conflict_era, ''), 'Unknown') as l, status, count(*)::int n from public.members where archived_at is null group by 1, 2) s),
    'by_paid_through', (select coalesce(jsonb_agg(jsonb_build_object('label', l, 'status', status, 'n', n)), '[]')
                from (select coalesce(paid_through_year::text, 'Unknown') as l, status, count(*)::int n from public.members where archived_at is null group by 1, 2) s),
    'expiring', (select count(*)::int from public.members where archived_at is null and status = 'Active' and paid_through_year <= y),
    'no_email', (select count(*)::int from public.members where archived_at is null and status = 'Active' and email is null),
    'undeliverable', (select count(*)::int from public.members where archived_at is null and status = 'Active' and undeliverable),
    'shared_email', (select coalesce(sum(c), 0)::int from (
                       select count(*) c from public.members
                       where archived_at is null and status = 'Active' and email is not null
                       group by email having count(*) > 1) s),
    'accounts', (select count(*)::int from public.portal_users p where not p.is_super_admin and p.disabled_at is null and private.account_ok(p.auth_user_id)),
    'goal', (select case when membership_goal is null then null else jsonb_build_object('goal', membership_goal, 'set_at', goal_set_at) end
             from public.post_settings where id = 1),
    'last_import', (select to_jsonb(r) from (select id, run_at, file_name, added, updated, archived, details
                                             from public.import_runs order by id desc limit 1) r)
  );
end $$;

