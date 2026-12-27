begin;
alter table public.messages add column if not exists read_at timestamptz;
create index if not exists msg_unread on public.messages(recipient,created_at desc,id desc) where read_at is null;

create or replace function public.inbox_status(actor uuid, seen uuid[] default '{}') returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from profiles p join auth.users u using(id)
   where p.id=actor and p.status='verified' and not p.suspended
   and u.email_confirmed_at is not null and edu(u.email)
   and p.university_domain=lower(split_part(u.email,'@',2))) then
   raise exception 'Yetkisiz işlem.';
 end if;
 if cardinality(seen)>0 then
   update messages set read_at=now() where recipient=actor and id=any(seen) and read_at is null;
 end if;
 return jsonb_build_object('userId', actor,
   'count',(select count(*) from messages where recipient=actor and read_at is null),
   'latest',(select jsonb_build_object('id',m.id,'sender',m.sender,'listing',m.listing,'peer',p.display_name,'created_at',m.created_at)
     from messages m join profiles p on p.id=m.sender where m.recipient=actor and m.read_at is null
     order by m.created_at desc,m.id desc limit 1));
end $$;
revoke all on function public.inbox_status(uuid,uuid[]) from public,authenticated,anon;
grant execute on function public.inbox_status(uuid,uuid[]) to service_role;
commit;
