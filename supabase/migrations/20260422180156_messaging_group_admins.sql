alter table public.conversation_participants add column if not exists is_admin boolean not null default false;

update public.conversation_participants
set is_admin = true
from public.conversations
where public.conversations.id = public.conversation_participants.conversation_id
  and public.conversations.type = 'group'
  and public.conversations.created_by = public.conversation_participants.user_id;

create index if not exists idx_conversation_participants_group_admins
  on public.conversation_participants (conversation_id, is_admin)
  where is_admin = true;
