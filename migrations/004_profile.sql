begin;
alter table public.profiles add column if not exists first_name text, add column if not exists last_name text;
create or replace function public.save_profile(actor uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 given text:=trim(d->>'first_name');
 family text:=trim(d->>'last_name');
begin
 perform public.market(actor,'profile',d);
 if coalesce(given,'')<>'' or coalesce(family,'')<>'' then
   if coalesce(length(given),0) not between 1 and 50 or coalesce(length(family),0) not between 1 and 50 then
     raise exception 'Ad ve soyad gerekli.';
   end if;
   update profiles set first_name=given,last_name=family,display_name=given||' '||left(family,1)||'.' where id=actor;
 end if;
 return '{}';
end $$;
revoke all on function public.save_profile(uuid,jsonb) from public,authenticated,anon;
grant execute on function public.save_profile(uuid,jsonb) to service_role;
commit;
