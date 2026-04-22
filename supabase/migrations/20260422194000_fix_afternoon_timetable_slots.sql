begin;

update public.academic_time_slots
set
  end_time = '16:05',
  label = case
    when label = '15:05-16:55' then '15:05-16:05'
    else label
  end,
  updated_at = now()
where start_time = '15:05'
  and end_time = '16:55';

update public.academic_time_slots
set
  start_time = '16:05',
  label = case
    when label = '16:55-17:00' then '16:05-17:00'
    else label
  end,
  updated_at = now()
where start_time = '16:55'
  and end_time = '17:00';

commit;
