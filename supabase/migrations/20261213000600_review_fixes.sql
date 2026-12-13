-- Fixes from code review: exact Member ID lookup for password links, numeric sort of shared-email groups, and a
-- backslash-safe roster search.

-- The server (secret key) finds the roster row for a typed username, comparing numeric IDs without leading zeros.
create function public.member_for_username(p_username text)
returns table (member_id text, email text, status text, archived_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.member_id, m.email, m.status, m.archived_at
  from public.members m
  where private.canon_id(m.member_id) = private.canon_id(p_username)
  limit 1
$$;
revoke all on function public.member_for_username(text) from public, anon, authenticated;
grant execute on function public.member_for_username(text) to service_role;

create or replace function public.find_members(p_query text)
returns table (member_id text, name text, status text, has_email boolean, has_account boolean, eligible boolean)
language plpgsql security definer set search_path = '' as $$
declare q text := btrim(coalesce(p_query, ''));
        n integer;
begin
  if not (private.has_permission('users.manage') and private.has_permission('members.read')) then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  if length(q) < 2 then
    return;
  end if;
  return query
  select m.member_id, m.name, m.status, m.email is not null,
         exists (select 1 from public.portal_users p where p.member_id = m.member_id),
         m.status = 'Active' and m.archived_at is null and m.email is not null
  from public.members m
  where m.name ilike '%' || replace(replace(replace(q, chr(92), ''), '%', ''), '_', '') || '%'
     or private.canon_id(m.member_id) = private.canon_id(q)
  order by m.name
  limit 20;
  get diagnostics n = row_count;
  perform private.log_event('members.searched', 'member', null, jsonb_build_object('results', n));
end $$;


create or replace function public.membership_summary() returns jsonb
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
    'shared_email', (select coalesce(jsonb_agg(g order by (g ->> 'n')::int desc), '[]') from (
                       select jsonb_build_object('n', count(*)::int, 'members', jsonb_agg(jsonb_build_object('member_id', member_id, 'name', name) order by name)) g
                       from public.members where archived_at is null and status = 'Active' and email is not null
                       group by email having count(*) > 1) s),
    'accounts', (select count(*)::int from public.portal_users p where not p.is_super_admin and p.disabled_at is null and private.account_ok(p.auth_user_id)),
    'last_import', (select to_jsonb(r) from (select id, run_at, file_name, added, updated, archived, details
                                             from public.import_runs order by id desc limit 1) r)
  );
end $$;

