-- The General settings no longer keep a department or website.
alter table public.post_settings drop column department, drop column website;

create or replace function public.save_post_settings(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  prev public.post_settings;
  g integer;
  k text;
  changed text[] := '{}';
  fields text[] := array['post_name','post_number','street','mailing_address','city','state','zip',
                       'phone','email','meeting_info','notes'];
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
    street = btrim(coalesce(p ->> 'street', '')),
    mailing_address = btrim(coalesce(p ->> 'mailing_address', '')),
    city = btrim(coalesce(p ->> 'city', '')),
    state = btrim(coalesce(p ->> 'state', '')),
    zip = btrim(coalesce(p ->> 'zip', '')),
    phone = btrim(coalesce(p ->> 'phone', '')),
    email = btrim(coalesce(p ->> 'email', '')),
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

