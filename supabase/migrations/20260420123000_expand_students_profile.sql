begin;

alter table public.students add column if not exists birth_date date;
alter table public.students add column if not exists document_id text;
alter table public.students add column if not exists contact_phone text;
alter table public.students add column if not exists contact_email text;
alter table public.students add column if not exists notes text;

create unique index if not exists idx_students_document_id_unique
  on public.students (document_id)
  where document_id is not null and btrim(document_id) <> '';

commit;
