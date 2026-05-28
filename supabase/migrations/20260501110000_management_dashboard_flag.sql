alter table public.users
  add column if not exists can_view_management_dashboard boolean not null default false;

create index if not exists idx_users_can_view_management_dashboard
  on public.users (can_view_management_dashboard)
  where can_view_management_dashboard = true;
