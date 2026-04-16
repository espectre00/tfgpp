begin;

create table if not exists public.user_sessions (
  sid varchar not null primary key,
  sess json not null,
  expire timestamptz not null
);

create index if not exists idx_user_sessions_expire on public.user_sessions (expire);

commit;
