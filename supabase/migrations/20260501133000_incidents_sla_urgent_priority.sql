do $$
declare
  constraint_name text;
begin
  select tc.constraint_name
    into constraint_name
  from information_schema.table_constraints tc
  join information_schema.check_constraints cc
    on cc.constraint_name = tc.constraint_name
  where tc.table_schema = 'public'
    and tc.table_name = 'incidents'
    and tc.constraint_type = 'CHECK'
    and cc.check_clause ilike '%priority%';

  if constraint_name is not null then
    execute format('alter table public.incidents drop constraint %I', constraint_name);
  end if;

  alter table public.incidents
    add constraint incidents_priority_check
    check (priority in ('baja', 'media', 'alta', 'urgente'));
end $$;
