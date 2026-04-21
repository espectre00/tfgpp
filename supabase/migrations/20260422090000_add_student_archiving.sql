begin;

alter table public.students add column if not exists is_archived boolean not null default false;
alter table public.students add column if not exists archived_at timestamptz;
alter table public.students add column if not exists archived_by integer references public.users (id) on delete set null;

create index if not exists idx_students_is_archived on public.students (is_archived);
create index if not exists idx_students_archived_by on public.students (archived_by) where archived_by is not null;

commit;
