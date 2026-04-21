begin;

alter table public.academic_groups
  add column if not exists source_config_group_id integer,
  add column if not exists source_academic_year_id integer;

alter table public.academic_subjects
  add column if not exists source_catalog_subject_id integer;

alter table public.teaching_assignments
  add column if not exists source_config_assignment_id integer,
  add column if not exists source_academic_year_id integer;

with group_matches as (
  select
    ag.id as legacy_group_id,
    acg.id as config_group_id,
    acg.academic_year_id,
    count(*) over (partition by ag.id) as match_count,
    row_number() over (partition by ag.id order by ay.start_date desc, acg.id desc) as match_rank
  from public.academic_groups ag
  inner join public.academic_config_groups acg
    on acg.name = ag.section_name
  inner join public.academic_levels al
    on al.id = acg.level_id
   and al.name = ag.level_name
  inner join public.academic_years ay
    on ay.id = acg.academic_year_id
  where ay.status in ('draft', 'in_review', 'published')
)
update public.academic_groups ag
set
  source_config_group_id = gm.config_group_id,
  source_academic_year_id = gm.academic_year_id
from group_matches gm
where ag.id = gm.legacy_group_id
  and ag.source_config_group_id is null
  and gm.match_count = 1
  and gm.match_rank = 1;

update public.academic_subjects legacy_subjects
set source_catalog_subject_id = catalog_subjects.id
from public.academic_catalog_subjects catalog_subjects
where legacy_subjects.source_catalog_subject_id is null
  and lower(legacy_subjects.name) = lower(catalog_subjects.name);

with assignment_matches as (
  select
    ta.id as legacy_assignment_id,
    ata.id as config_assignment_id,
    ata.academic_year_id,
    count(*) over (partition by ta.id) as match_count,
    row_number() over (partition by ta.id order by ay.start_date desc, ata.id desc) as match_rank
  from public.teaching_assignments ta
  inner join public.academic_groups ag
    on ag.id = ta.group_id
  inner join public.academic_subjects legacy_subjects
    on legacy_subjects.id = ta.subject_id
  inner join public.academic_teacher_assignments ata
    on ata.teacher_id = ta.teacher_id
  inner join public.academic_group_subjects ags
    on ags.id = ata.group_subject_id
  inner join public.academic_config_groups acg
    on acg.id = ags.group_id
   and acg.name = ag.section_name
  inner join public.academic_levels al
    on al.id = acg.level_id
   and al.name = ag.level_name
  inner join public.academic_catalog_subjects catalog_subjects
    on catalog_subjects.id = ags.subject_id
   and lower(catalog_subjects.name) = lower(legacy_subjects.name)
  inner join public.academic_years ay
    on ay.id = ata.academic_year_id
  where ay.status in ('draft', 'in_review', 'published')
)
update public.teaching_assignments ta
set
  source_config_assignment_id = am.config_assignment_id,
  source_academic_year_id = am.academic_year_id
from assignment_matches am
where ta.id = am.legacy_assignment_id
  and ta.source_config_assignment_id is null
  and am.match_count = 1
  and am.match_rank = 1;

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'academic_audit_log_academic_year_id_fkey'
      and conrelid = 'public.academic_audit_log'::regclass
  ) then
    alter table public.academic_audit_log
      drop constraint academic_audit_log_academic_year_id_fkey;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'academic_audit_log_academic_year_id_fkey'
      and conrelid = 'public.academic_audit_log'::regclass
  ) then
    alter table public.academic_audit_log
      add constraint academic_audit_log_academic_year_id_fkey
      foreign key (academic_year_id) references public.academic_years (id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'academic_groups_source_config_group_id_fkey'
      and conrelid = 'public.academic_groups'::regclass
  ) then
    alter table public.academic_groups
      add constraint academic_groups_source_config_group_id_fkey
      foreign key (source_config_group_id) references public.academic_config_groups (id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'academic_groups_source_academic_year_id_fkey'
      and conrelid = 'public.academic_groups'::regclass
  ) then
    alter table public.academic_groups
      add constraint academic_groups_source_academic_year_id_fkey
      foreign key (source_academic_year_id) references public.academic_years (id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'academic_subjects_source_catalog_subject_id_fkey'
      and conrelid = 'public.academic_subjects'::regclass
  ) then
    alter table public.academic_subjects
      add constraint academic_subjects_source_catalog_subject_id_fkey
      foreign key (source_catalog_subject_id) references public.academic_catalog_subjects (id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'teaching_assignments_source_config_assignment_id_fkey'
      and conrelid = 'public.teaching_assignments'::regclass
  ) then
    alter table public.teaching_assignments
      add constraint teaching_assignments_source_config_assignment_id_fkey
      foreign key (source_config_assignment_id) references public.academic_teacher_assignments (id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'teaching_assignments_source_academic_year_id_fkey'
      and conrelid = 'public.teaching_assignments'::regclass
  ) then
    alter table public.teaching_assignments
      add constraint teaching_assignments_source_academic_year_id_fkey
      foreign key (source_academic_year_id) references public.academic_years (id) on delete cascade;
  end if;
end $$;

create unique index if not exists idx_academic_groups_source_config_group_unique
  on public.academic_groups (source_config_group_id)
  where source_config_group_id is not null;

create index if not exists idx_academic_groups_source_academic_year
  on public.academic_groups (source_academic_year_id);

create unique index if not exists idx_academic_subjects_source_catalog_subject_unique
  on public.academic_subjects (source_catalog_subject_id)
  where source_catalog_subject_id is not null;

create unique index if not exists idx_teaching_assignments_source_config_assignment_unique
  on public.teaching_assignments (source_config_assignment_id)
  where source_config_assignment_id is not null;

create index if not exists idx_teaching_assignments_source_academic_year
  on public.teaching_assignments (source_academic_year_id, teacher_id);

commit;
