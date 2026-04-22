alter table public.conversation_participants add column if not exists archived_at timestamptz;

create index if not exists idx_conversation_participants_archived_at
  on public.conversation_participants (user_id, archived_at);
