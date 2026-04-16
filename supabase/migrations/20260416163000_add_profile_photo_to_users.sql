begin;

alter table public.users
  add column if not exists profile_photo_mime_type text,
  add column if not exists profile_photo_data bytea;

alter table public.users
  drop column if exists profile_photo_url;

commit;
