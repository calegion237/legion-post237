-- Roster import (card #29) and membership dashboard (card #30).
-- The server never keeps the uploaded CSV. It parses it in memory and passes the rows to these functions, which compare
-- them with the stored roster (preview) or apply the difference in one transaction (confirm).

create function private.roster_incoming(p_rows jsonb)
returns table (member_id text, name text, post_number text, member_type text, address text, undeliverable boolean,
               email text, phone text, branch text, conflict_era text, continuous_years integer,
               paid_through_year integer, status text)
language sql immutable set search_path = '' as $$
  select * from jsonb_to_recordset(p_rows) as r(member_id text, name text, post_number text, member_type text,
    address text, undeliverable boolean, email text, phone text, branch text, conflict_era text,
    continuous_years integer, paid_through_year integer, status text)
$$;

-- How the file differs from the stored roster. kind: added | updated | restored | archived | unchanged.
create function private.roster_diff(p_rows jsonb)
returns table (kind text, member_id text, name text, changes jsonb)
language sql stable set search_path = '' as $$
  with inc as (select * from private.roster_incoming(p_rows)),
  matched as (
    select i.member_id, i.name, m.archived_at,
      (select coalesce(jsonb_agg(jsonb_build_object('field', v.f, 'old', v.o, 'new', v.n) order by v.f), '[]'::jsonb)
         from (values
           ('name', m.name, i.name),
           ('post_number', m.post_number, i.post_number),
           ('member_type', m.member_type, i.member_type),
           ('address', m.address, i.address),
           ('undeliverable', m.undeliverable::text, i.undeliverable::text),
           ('email', m.email, i.email),
           ('phone', m.phone, i.phone),
           ('branch', m.branch, i.branch),
           ('conflict_era', m.conflict_era, i.conflict_era),
           ('continuous_years', m.continuous_years::text, i.continuous_years::text),
           ('paid_through_year', m.paid_through_year::text, i.paid_through_year::text),
           ('status', m.status, i.status)
         ) v(f, o, n) where v.o is distinct from v.n) as changes
    from inc i join public.members m on m.member_id = i.member_id
  )
  select 'added', i.member_id, i.name, '[]'::jsonb
    from inc i where not exists (select 1 from public.members m where m.member_id = i.member_id)
  union all
  select case when mt.archived_at is not null then 'restored'
              when jsonb_array_length(mt.changes) > 0 then 'updated' else 'unchanged' end,
         mt.member_id, mt.name, mt.changes
    from matched mt
  union all
  select 'archived', m.member_id, m.name, '[]'::jsonb
    from public.members m
    where m.archived_at is null and not exists (select 1 from inc i where i.member_id = m.member_id)
$$;

-- Applies the import in one transaction. Refuses to archive more than half the roster unless forced.
create function private.apply_roster(p_rows jsonb, p_file_name text, p_actor uuid, p_force boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  n_added int; n_updated int; n_restored int; n_archived int; n_same int; n_live int; run_id bigint;
  fields jsonb;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'The file has no members' using errcode = '22023';
  end if;
  create temporary table diff on commit drop as select * from private.roster_diff(p_rows);
  select count(*) filter (where kind = 'added'), count(*) filter (where kind = 'updated'),
         count(*) filter (where kind = 'restored'), count(*) filter (where kind = 'archived'),
         count(*) filter (where kind = 'unchanged')
    into n_added, n_updated, n_restored, n_archived, n_same from diff;
  select count(*) into n_live from public.members where archived_at is null;
  if n_archived * 2 > n_live and not p_force then
    raise exception 'This file would archive % of % members; confirm it is the full roster', n_archived, n_live
      using errcode = '22023';
  end if;
  select coalesce(jsonb_object_agg(f, c), '{}'::jsonb) into fields from (
    select ch ->> 'field' f, count(*)::int c from diff, jsonb_array_elements(diff.changes) ch group by 1) x;

  insert into public.import_runs (run_by, file_name, added, updated, archived, problems, details)
  values (p_actor, left(p_file_name, 200), n_added, n_updated + n_restored, n_archived, 0,
          jsonb_build_object('restored', n_restored, 'unchanged', n_same, 'changed_fields', fields))
  returning id into run_id;

  insert into public.members (member_id, name, post_number, member_type, address, undeliverable, email, phone, branch,
                              conflict_era, continuous_years, paid_through_year, status, last_import_id)
  select i.member_id, i.name, i.post_number, i.member_type, i.address, coalesce(i.undeliverable, false), i.email,
         i.phone, i.branch, i.conflict_era, i.continuous_years, i.paid_through_year, i.status, run_id
  from private.roster_incoming(p_rows) i join diff d on d.member_id = i.member_id and d.kind = 'added';

  update public.members m set name = i.name, post_number = i.post_number, member_type = i.member_type,
         address = i.address, undeliverable = coalesce(i.undeliverable, false), email = i.email, phone = i.phone,
         branch = i.branch, conflict_era = i.conflict_era, continuous_years = i.continuous_years,
         paid_through_year = i.paid_through_year, status = i.status, archived_at = null, archived_reason = null,
         last_import_id = run_id, updated_at = now()
  from private.roster_incoming(p_rows) i join diff d on d.member_id = i.member_id and d.kind in ('updated', 'restored')
  where m.member_id = i.member_id;

  update public.members m set archived_at = now(), archived_reason = 'Absent from roster import',
         last_import_id = run_id, updated_at = now()
  from diff d where d.member_id = m.member_id and d.kind = 'archived';

  insert into public.audit_log (actor, actor_username, action, target_type, target_id, details)
  values (p_actor, (select username from public.portal_users where auth_user_id = p_actor), 'roster.imported', 'import',
          run_id::text, jsonb_build_object('added', n_added, 'updated', n_updated, 'restored', n_restored,
                                           'archived', n_archived, 'file', left(p_file_name, 200)));
  return jsonb_build_object('run_id', run_id, 'added', n_added, 'updated', n_updated, 'restored', n_restored,
                            'archived', n_archived, 'unchanged', n_same);
end $$;

-- What the screen calls (permission and authenticator checked here).
create function public.preview_roster_import(p_rows jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare live int;
begin
  if not private.has_permission('members.import') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  select count(*) into live from public.members where archived_at is null;
  return (select jsonb_build_object(
    'live', live,
    'unchanged', count(*) filter (where kind = 'unchanged'),
    'added', coalesce(jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name)) filter (where kind = 'added'), '[]'),
    'updated', coalesce(jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name, 'changes', changes))
                        filter (where kind = 'updated'), '[]'),
    'restored', coalesce(jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name)) filter (where kind = 'restored'), '[]'),
    'archived', coalesce(jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name)) filter (where kind = 'archived'), '[]'))
    from private.roster_diff(p_rows));
end $$;

create function public.apply_roster_import(p_rows jsonb, p_file_name text, p_force boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_permission('members.import') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  return private.apply_roster(p_rows, p_file_name, (select auth.uid()), p_force);
end $$;

-- Membership dashboard: one logged read of counts and short lists, for people who may read member data.
create function public.membership_summary() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y int := extract(year from now());
begin
  if not private.has_permission('members.read') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  perform private.log_event('dashboard.viewed', 'dashboard', null, '{}');
  return jsonb_build_object(
    'year', y,
    'by_status', (select coalesce(jsonb_agg(jsonb_build_object('label', status, 'n', n) order by n desc), '[]')
                  from (select status, count(*)::int n from public.members where archived_at is null group by 1) s),
    'archived', (select count(*)::int from public.members where archived_at is not null),
    'by_type', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(nullif(member_type, ''), 'Unknown'), 'n', n) order by n desc), '[]')
                from (select member_type, count(*)::int n from public.members where archived_at is null and status = 'Active' group by 1) s),
    'by_branch', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(nullif(branch, ''), 'Unknown'), 'n', n) order by n desc), '[]')
                  from (select branch, count(*)::int n from public.members where archived_at is null and status = 'Active' group by 1) s),
    'by_era', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(nullif(conflict_era, ''), 'Unknown'), 'n', n) order by n desc), '[]')
               from (select conflict_era, count(*)::int n from public.members where archived_at is null and status = 'Active' group by 1) s),
    'by_paid_through', (select coalesce(jsonb_agg(jsonb_build_object('label', paid_through_year::text, 'n', n) order by paid_through_year), '[]')
                        from (select paid_through_year, count(*)::int n from public.members where archived_at is null and status = 'Active' and paid_through_year is not null group by 1) s),
    'expiring', (select coalesce(jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name, 'year', paid_through_year) order by name), '[]')
                 from public.members where archived_at is null and status = 'Active' and paid_through_year <= y),
    'no_email', (select coalesce(jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name) order by name), '[]')
                 from public.members where archived_at is null and status = 'Active' and email is null),
    'undeliverable', (select count(*)::int from public.members where archived_at is null and status = 'Active' and undeliverable),
    'shared_email', (select coalesce(jsonb_agg(g order by g ->> 'n' desc), '[]') from (
                       select jsonb_build_object('n', count(*)::int, 'members', jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name) order by name)) g
                       from public.members where archived_at is null and status = 'Active' and email is not null
                       group by email having count(*) > 1) s),
    'accounts', (select count(*)::int from public.portal_users p where not p.is_super_admin and p.disabled_at is null and private.account_ok(p.auth_user_id)),
    'last_import', (select to_jsonb(r) from (select id, run_at, file_name, added, updated, archived, details
                                             from public.import_runs order by id desc limit 1) r)
  );
end $$;

revoke all on function private.roster_incoming(jsonb), private.roster_diff(jsonb),
  private.apply_roster(jsonb, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.preview_roster_import(jsonb), public.apply_roster_import(jsonb, text, boolean),
  public.membership_summary() from public, anon, authenticated;
grant execute on function public.preview_roster_import(jsonb), public.apply_roster_import(jsonb, text, boolean),
  public.membership_summary() to authenticated, service_role;
grant execute on function private.apply_roster(jsonb, text, uuid, boolean) to service_role;
