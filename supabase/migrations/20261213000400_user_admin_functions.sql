-- Functions behind the Users and roles screen (card #27). Both need users.manage (and an MFA session where the role
-- requires one); neither is open to ordinary members.

-- Every portal account with its roles and authenticator state.
create function public.list_portal_users()
returns table (auth_user_id uuid, username text, display_name text, is_super_admin boolean, disabled boolean,
               member_status text, roles text[], needs_mfa boolean, mfa_enrolled boolean, last_sign_in timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_permission('users.manage') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  return query
  select p.auth_user_id, p.username, p.display_name, p.is_super_admin, p.disabled_at is not null,
         m.status,
         coalesce((select array_agg(ur.role_key order by ur.role_key) from public.user_roles ur
                   where ur.auth_user_id = p.auth_user_id), '{}'::text[]),
         p.is_super_admin or exists (select 1 from public.user_roles ur join public.roles r on r.key = ur.role_key
                                      where ur.auth_user_id = p.auth_user_id and r.requires_mfa),
         exists (select 1 from auth.mfa_factors f where f.user_id = p.auth_user_id and f.status = 'verified'),
         u.last_sign_in_at
  from public.portal_users p
  left join public.members m on m.member_id = p.member_id
  left join auth.users u on u.id = p.auth_user_id
  order by p.is_super_admin desc, p.display_name nulls last, p.username;
end $$;

-- Find roster members to give an account to. Searches name or Member ID; the search is logged (without the text).
create function public.find_members(p_query text)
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
  where m.name ilike '%' || replace(replace(q, '%', ''), '_', '') || '%'
     or private.canon_id(m.member_id) = private.canon_id(q)
  order by m.name
  limit 20;
  get diagnostics n = row_count;
  perform private.log_event('members.searched', 'member', null, jsonb_build_object('results', n));
end $$;

revoke all on function public.list_portal_users(), public.find_members(text) from public, anon, authenticated;
grant execute on function public.list_portal_users(), public.find_members(text) to authenticated, service_role;
