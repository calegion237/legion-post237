-- Member IDs are printed with leading zeros, but people drop them. Numeric IDs are compared without leading zeros,
-- and the hidden login address uses that form (205494310@portal.calegion237.org). Other IDs compare case-insensitively.
create function private.canon_id(id text) returns text
language sql immutable set search_path = '' as $$
  select case when id ~ '^[0-9]+$' then regexp_replace(id, '^0+(?=[0-9])', '') else lower(id) end
$$;

create or replace function private.gate_new_user() returns trigger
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
               where private.canon_id(m.member_id) = uname and m.status = 'Active' and m.archived_at is null
                 and m.email is not null)
       or exists (select 1 from public.admin_added_users a
                  where a.username = uname and (a.expires_at is null or a.expires_at > now())) then
      return new;
    end if;
  end if;
  raise exception 'Sign-in is not available for this account' using errcode = '42501';
end $$;

create or replace function private.provision_user() returns trigger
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
    select m.member_id, m.name into mid, dname from public.members m where private.canon_id(m.member_id) = uname;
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
