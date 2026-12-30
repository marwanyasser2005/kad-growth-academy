// Keep the server allowlist and browser's exact role/grade policy in lockstep.
import {writeFileSync} from 'node:fs';
import {groups} from '../src/core/positions.mjs';
import {allowedGrades} from '../src/core/intake.mjs';
const rules=[];for(const path of ['student','graduate','employee'])for(const g of groups)for(const job of g.jobs)for(const grade of allowedGrades(path,job.id))rules.push(` ('${path}','${job.id}','${grade}')`);
const sql=`-- Generated from src/core/intake.mjs. Existing records are preserved; invalid historical profiles require operator review.
begin;
create schema if not exists kad_private;
revoke all on schema kad_private from public,anon,authenticated;
create table if not exists kad_private.intake_rules(path text not null,job text not null,grade text not null,primary key(path,job,grade));
revoke all on kad_private.intake_rules from public,anon,authenticated;
insert into kad_private.intake_rules(path,job,grade) values\n${rules.join(',\n')}\non conflict do nothing;
create or replace function public.kad_profile_policy_valid(p_path text,p_job text,p_grade text,p_goal text,p_days integer) returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(p_goal in ('communication','digital','ai') and ((p_path='student' and p_days in (30,45,60)) or (p_path in ('graduate','employee') and p_days is null)) and exists(select 1 from kad_private.intake_rules r where r.path=p_path and r.job=p_job and r.grade=p_grade),false)
$$;
revoke all on function public.kad_profile_policy_valid(text,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.kad_profile_policy_valid(text,text,text,text,integer) to authenticated;
create or replace function kad_private.check_profile() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not public.kad_profile_policy_valid(new.path,new.job,new.grade,new.goal,new.days) then
  raise exception 'Invalid career profile: role, stage, grade or duration mismatch' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function kad_private.check_profile() from public,anon,authenticated;
drop trigger if exists kad_validate_career_profile on public.kad_journeys;
create trigger kad_validate_career_profile before insert or update of path,job,grade,goal,days on public.kad_journeys for each row execute function kad_private.check_profile();
-- Direct client updates, deletes or inserts of official profiles remain forbidden.
revoke insert,update,delete,truncate on public.kad_journeys from public,anon,authenticated;
create or replace function public.kad_enroll(kind text,duration integer,student_name text,position_code text,level_code text,priority text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or exists(select from public.kad_journeys where person=auth.uid()) then raise exception 'Already enrolled or unauthorized'; end if;
 if not public.kad_profile_policy_valid(kind,position_code,level_code,priority,duration) then raise exception 'Invalid career profile' using errcode='23514'; end if;
 insert into public.kad_journeys(full_name,job,grade,goal,person,path,state,days)
 values(trim(student_name),position_code,level_code,priority,auth.uid(),kind,case when kind='employee' then 'pending' else 'active' end,duration);
end $$;
revoke all on function public.kad_enroll(text,integer,text,text,text,text) from public,anon,authenticated;
grant execute on function public.kad_enroll(text,integer,text,text,text,text) to authenticated;
create table if not exists kad_private.profile_audit(id bigint generated always as identity primary key,old_journey uuid not null references public.kad_journeys(id) on delete cascade,new_journey uuid references public.kad_journeys(id) on delete cascade,event text not null,reason text not null,recorded timestamptz not null default current_timestamp);
revoke all on kad_private.profile_audit from public,anon,authenticated;
-- Corrections are explicit, database-operator-only, and preserve history/previous milestones.
create or replace function public.kad_correct_profile(current_id uuid,target_job text,target_grade text,target_goal text,reason text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare j public.kad_journeys; new_id uuid;
begin
 select * into strict j from public.kad_journeys where id=current_id and state<>'closed' for update;
 if length(trim(coalesce(reason,'')))<5 then raise exception 'Correction reason required'; end if;
 if not public.kad_profile_policy_valid(j.path,target_job,target_grade,target_goal,j.days) then raise exception 'Invalid correction'; end if;
 update public.kad_journeys set state='closed',closed_at=current_timestamp where id=j.id;
 insert into public.kad_journeys(full_name,job,grade,goal,person,path,state,days,started)
 values(j.full_name,target_job,target_grade,target_goal,j.person,j.path,j.state,j.days,j.started) returning id into new_id;
 insert into kad_private.profile_audit(old_journey,new_journey,event,reason) values(j.id,new_id,'correction',trim(reason));
 return new_id;
end $$;
revoke all on function public.kad_correct_profile(uuid,text,text,text,text) from public,anon,authenticated;
create or replace function public.kad_transition(current_id uuid,target text) returns void
language plpgsql security invoker set search_path='' as $$
declare j public.kad_journeys; new_id uuid;
begin
 select * into strict j from public.kad_journeys where id=current_id and state<>'closed' for update;
 if j.path='employee' and j.state='pending' and target='employee' then
  if not public.kad_profile_policy_valid(j.path,j.job,j.grade,j.goal,j.days) then raise exception 'Review invalid profile before approval'; end if;
  update public.kad_journeys set state='active',started=current_date where id=j.id;
  insert into kad_private.profile_audit(old_journey,new_journey,event,reason) values(j.id,j.id,'approval','Operator confirmed employee');
 elsif (j.path='graduate' and target='employee') or (j.path='student' and target='graduate') then
  if not public.kad_profile_policy_valid(target,j.job,'junior',j.goal,null) then raise exception 'Review target role before transition'; end if;
  update public.kad_journeys set state='closed',closed_at=current_timestamp where id=j.id;
  insert into public.kad_journeys(full_name,job,grade,goal,person,path,state) values(j.full_name,j.job,'junior',j.goal,j.person,target,'active') returning id into new_id;
  insert into kad_private.profile_audit(old_journey,new_journey,event,reason) values(j.id,new_id,'transition','Operator confirmed career transition');
 else raise exception 'Invalid transition'; end if;
end $$;
revoke all on function public.kad_transition(uuid,text) from public,anon,authenticated;
-- Invalid historic paths remain visible to their owner but cannot acquire new training records.
drop policy if exists self_report on public.kad_milestones;
create policy self_report on public.kad_milestones for insert to authenticated with check(exists(select from public.kad_journeys where id=journey and person=auth.uid() and state='active' and (days is null or current_date<started+days) and public.kad_profile_policy_valid(path,job,grade,goal,days)));
commit;
`;
writeFileSync(new URL('../supabase/migrations/20261231005500_career_profile_policy.sql',import.meta.url),sql);
console.log('Generated',rules.length,'valid path/job/grade combinations');
