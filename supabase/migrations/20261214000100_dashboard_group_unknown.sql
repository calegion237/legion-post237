-- Blank and missing values are grouped together as Unknown (duplicate labels).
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
    'by_type', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(nullif(member_type, ''), 'Unknown'), 'n', n) order by n desc), '[]')
                from (select coalesce(nullif(member_type, ''), 'Unknown') as member_type, count(*)::int n from public.members where archived_at is null and status = 'Active' group by 1) s),
    'by_branch', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(nullif(branch, ''), 'Unknown'), 'n', n) order by n desc), '[]')
                  from (select coalesce(nullif(branch, ''), 'Unknown') as branch, count(*)::int n from public.members where archived_at is null and status = 'Active' group by 1) s),
    'by_era', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(nullif(conflict_era, ''), 'Unknown'), 'n', n) order by n desc), '[]')
               from (select coalesce(nullif(conflict_era, ''), 'Unknown') as conflict_era, count(*)::int n from public.members where archived_at is null and status = 'Active' group by 1) s),
    'by_paid_through', (select coalesce(jsonb_agg(jsonb_build_object('label', paid_through_year::text, 'n', n) order by paid_through_year), '[]')
                        from (select paid_through_year, count(*)::int n from public.members where archived_at is null and status = 'Active' and paid_through_year is not null group by 1) s),
    'expiring', (select count(*)::int from public.members where archived_at is null and status = 'Active' and paid_through_year <= y),
    'no_email', (select count(*)::int from public.members where archived_at is null and status = 'Active' and email is null),
    'undeliverable', (select count(*)::int from public.members where archived_at is null and status = 'Active' and undeliverable),
    'shared_email', (select coalesce(sum(c), 0)::int from (
                       select count(*) c from public.members
                       where archived_at is null and status = 'Active' and email is not null
                       group by email having count(*) > 1) s),
    'accounts', (select count(*)::int from public.portal_users p where not p.is_super_admin and p.disabled_at is null and private.account_ok(p.auth_user_id)),
    'last_import', (select to_jsonb(r) from (select id, run_at, file_name, added, updated, archived, details
                                             from public.import_runs order by id desc limit 1) r)
  );
end $$;

