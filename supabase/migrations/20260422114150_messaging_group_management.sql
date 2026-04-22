alter table public.conversations add column if not exists is_closed boolean not null default false;
alter table public.conversations add column if not exists closed_at timestamptz;
alter table public.conversations add column if not exists closed_by integer references public.users (id) on delete set null;

create index if not exists idx_conversations_is_closed on public.conversations (is_closed);
create index if not exists idx_conversations_closed_by on public.conversations (closed_by) where closed_by is not null;
