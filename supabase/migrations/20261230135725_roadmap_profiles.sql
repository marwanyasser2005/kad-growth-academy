begin;
create table public.kad_journeys(
 id uuid primary key default gen_random_uuid(),
 person uuid not null default auth.uid() references auth.users(id) on delete cascade,
 full_name text not null check(length(trim(full_name)) between 2 and 100),
 job text not null check(length(job) between 2 and 120),
 grade text not null check(grade in ('intern','junior','intermediate','senior','team-leader','section-head','department-manager','director')),
 goal text not null check(goal in ('communication','digital','ai')),
 path text not null check(path in ('student','graduate','employee')),
 state text not null check(state in ('active','pending','closed')),
 started date not null default current_date,
 days integer,
 closed_at timestamptz,
 check((path='student' and days is not null and days in (30,45,60)) or (path<>'student' and days is null)),
 check((state='closed')=(closed_at is not null)),
 check(state<>'pending' or path='employee')
);
create unique index kad_one_journey on public.kad_journeys(person) where state<>'closed';
create table public.kad_milestones(
 journey uuid references public.kad_journeys(id) on delete cascade,
 task text check(length(task) between 1 and 64),
 recorded timestamptz not null default now(), primary key(journey,task)
);
alter table public.kad_journeys enable row level security;
alter table public.kad_milestones enable row level security;
revoke all on public.kad_journeys,public.kad_milestones from public,anon,authenticated;
grant select on public.kad_journeys,public.kad_milestones to authenticated;
grant insert(journey,task) on public.kad_milestones to authenticated;
create policy own_journey on public.kad_journeys for select to authenticated using(person=auth.uid());
create policy own_steps on public.kad_milestones for select to authenticated using(exists(select from public.kad_journeys where id=journey and person=auth.uid()));
create policy self_report on public.kad_milestones for insert to authenticated with check(exists(select from public.kad_journeys where id=journey and person=auth.uid() and state='active' and (days is null or current_date<started+days)));
create function public.kad_enroll(kind text,duration integer,student_name text,position_code text,level_code text,priority text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or exists(select from public.kad_journeys where person=auth.uid()) then raise exception 'Already enrolled or unauthorized'; end if;
 insert into public.kad_journeys(full_name,job,grade,goal,person,path,state,days) values(student_name,position_code,case when kind='student' then 'intern' when kind='graduate' then 'junior' else level_code end,priority,auth.uid(),kind,case when kind='employee' then 'pending' else 'active' end,duration);
end $$;
revoke all on function public.kad_enroll(text,integer,text,text,text,text) from public,anon;
grant execute on function public.kad_enroll(text,integer,text,text,text,text) to authenticated;
-- Only an authorized database operator can record a confirmed change.
create function public.kad_transition(current_id uuid, target text) returns void
language plpgsql security invoker set search_path='' as $$
declare j public.kad_journeys;
begin
 select * into strict j from public.kad_journeys where id=current_id and state<>'closed' for update;
 if j.path='employee' and j.state='pending' and target='employee' then
  update public.kad_journeys set state='active',started=current_date where id=j.id;
 elsif (j.path='graduate' and target='employee') or (j.path='student' and target='graduate') then
  update public.kad_journeys set state='closed',closed_at=now() where id=j.id;
  insert into public.kad_journeys(full_name,job,grade,goal,person,path,state) values(j.full_name,j.job,'junior',j.goal,j.person,target,'active');
 else raise exception 'Invalid transition'; end if;
end $$;
revoke all on function public.kad_transition(uuid,text) from public,anon,authenticated;
-- Private bucket provisioned manually in the test project's SQL Editor.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('kad-work','kad-work',false,5242880,array['application/pdf'])
 on conflict(id) do nothing;
do $$ begin
 if exists(select from storage.buckets where id='kad-work' and public) then
 raise exception 'Existing kad-work bucket is public. Review its settings first.';
 end if;
end $$;
-- Restrict uploads to the owner's current training record.
create policy kad_work_insert on storage.objects for insert to authenticated
 with check (bucket_id='kad-work' and (storage.foldername(name))[1]=auth.uid()::text
 and exists(select from public.kad_journeys where id::text=(storage.foldername(name))[2] and person=auth.uid() and state='active' and (days is null or current_date<started+days)));
create policy kad_work_view on storage.objects for select to authenticated
 using(bucket_id='kad-work' and (storage.foldername(name))[1]=auth.uid()::text);
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables) then
 if not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kad_journeys') then
  alter publication supabase_realtime add table public.kad_journeys;
 end if;
 if not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kad_milestones') then
  alter publication supabase_realtime add table public.kad_milestones;
 end if;
 end if;
end $$;
commit;
