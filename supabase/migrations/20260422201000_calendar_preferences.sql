begin;

create table if not exists public.user_calendar_preferences (
  user_id integer primary key references public.users (id) on delete cascade,
  show_global_events boolean not null default true,
  default_view text not null default 'month' check (default_view in ('week', 'month')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

commit;
