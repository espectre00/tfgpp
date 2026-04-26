alter table public.announcements
add column if not exists notification_version integer;

update public.announcements
set notification_version = 1
where notification_version is null
   or notification_version < 1;

alter table public.announcements
alter column notification_version set default 1;

alter table public.announcements
alter column notification_version set not null;

create table if not exists public.announcement_reads (
  announcement_id integer not null references public.announcements (id) on delete cascade,
  user_id integer not null references public.users (id) on delete cascade,
  last_seen_version integer not null,
  last_read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

create index if not exists idx_announcement_reads_user
  on public.announcement_reads (user_id, last_read_at desc);
