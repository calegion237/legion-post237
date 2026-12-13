-- my_access() also says whether this account must use an authenticator app (card #26): the Super Admin, or anyone who
-- holds a role flagged requires_mfa. Ordinary members sign in with just their password.
create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_build_object(
      'username', p.username,
      'display_name', p.display_name,
      'is_super_admin', p.is_super_admin,
      'active', private.account_ok(p.auth_user_id),
      'mfa', private.is_mfa(),
      'needs_mfa', p.is_super_admin or exists (
        select 1 from public.user_roles ur join public.roles r on r.key = ur.role_key
        where ur.auth_user_id = p.auth_user_id and r.requires_mfa),
      'roles', coalesce((select jsonb_agg(ur.role_key order by ur.role_key) from public.user_roles ur
                         where ur.auth_user_id = p.auth_user_id), '[]'::jsonb),
      'permissions', coalesce((select jsonb_agg(pm.key order by pm.key) from public.permissions pm
                                where private.has_permission(pm.key)), '[]'::jsonb))
    from public.portal_users p
    where p.auth_user_id = (select auth.uid())
  ), jsonb_build_object('active', false))
$$;
revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated, service_role;
