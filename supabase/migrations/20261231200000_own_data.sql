-- Everybody can remove the own files and the own cloud account. Nothing here touches the data of another person.
-- Safe to run more than once.
begin;
drop policy if exists kad_work_delete on storage.objects;
create policy kad_work_delete on storage.objects for delete to authenticated
 using(bucket_id='kad-work' and (storage.foldername(name))[1]=auth.uid()::text);
-- Files go through the storage service first. Deleting the account afterwards also removes the profile, the recorded steps
-- and the correction notes, because they depend on it.
create or replace function public.kad_delete_account() returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null then raise exception 'Not signed in' using errcode='28000'; end if;
 if exists(select from storage.objects where bucket_id='kad-work' and (storage.foldername(name))[1]=me::text) then
  raise exception 'Delete your files first' using errcode='55000';
 end if;
 delete from auth.users where id=me;
end $$;
revoke all on function public.kad_delete_account() from public,anon,authenticated;
grant execute on function public.kad_delete_account() to authenticated;
commit;
