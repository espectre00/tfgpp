alter table public.messages add column if not exists message_type text not null default 'user';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'messages_message_type_check'
  ) then
    alter table public.messages
      add constraint messages_message_type_check
      check (message_type in ('user', 'system'));
  end if;
end $$;

create index if not exists idx_messages_conversation_type_created_at
  on public.messages (conversation_id, message_type, created_at);
