-- One-time recovery codes for authenticator-app (TOTP) sign-in (card #25).
-- Only a hash of each code is stored. The table has RLS on and no API grants: only the server (secret key) uses it.
create table public.recovery_codes (
  id           bigint generated always as identity primary key,
  auth_user_id uuid not null references auth.users (id) on delete cascade,
  code_hash    text not null,
  created_at   timestamptz not null default now(),
  used_at      timestamptz,
  unique (auth_user_id, code_hash)
);
alter table public.recovery_codes enable row level security;
revoke all on public.recovery_codes from anon, authenticated;
grant all on public.recovery_codes to service_role;
grant usage, select on sequence public.recovery_codes_id_seq to service_role;

-- Sign-in attempts are rate-limited by counting recent failures in the audit log.
create index audit_log_action_target_at on public.audit_log (action, target_id, at desc);
