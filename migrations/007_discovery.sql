-- 007 Discovery. Apply after 006 on existing databases.
alter table public.listings add column if not exists details jsonb not null default '{}';
alter table public.favorites add column if not exists watch jsonb;
update public.favorites f set watch=jsonb_build_object('sale',l.sale,'rent',l.rent) from public.listings l where l.id=f.listing and watch is null;

create table if not exists public.searches(
 id uuid primary key default gen_random_uuid(), member uuid not null references public.profiles on delete cascade,
 label varchar(50) not null, filters jsonb not null, created_at timestamptz default now(), unique(member,label));
create table if not exists public.listing_reports(
 id uuid primary key default gen_random_uuid(), member uuid not null references public.profiles,
 listing uuid not null references public.listings, reason text not null, note varchar(500), created_at timestamptz default now(),
 decision text, moderator uuid references public.profiles, resolved_at timestamptz, unique(member,listing));
create table if not exists public.wanted(
 id uuid primary key default gen_random_uuid(), member uuid not null references public.profiles,
 title varchar(90) not null, category text not null, campus varchar(65) not null, budget numeric(12,2) check(budget>0),
 course varchar(30), body varchar(500), created_at timestamptz default now(), closed boolean default false);
create table if not exists public.suggestions(
 request_id uuid references public.wanted on delete cascade, listing uuid references public.listings on delete cascade,
 created_at timestamptz default now(), primary key(request_id,listing));
create table if not exists public.notice_reads(
 member uuid references public.profiles on delete cascade, token varchar(100), primary key(member,token));
alter table public.searches enable row level security;
alter table public.listing_reports enable row level security;
alter table public.wanted enable row level security;
alter table public.suggestions enable row level security;
alter table public.notice_reads enable row level security;
revoke all on public.searches,public.listing_reports,public.wanted,public.suggestions,public.notice_reads from public,anon,authenticated;

create or replace function public.check_meeting() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare allowed jsonb;
begin
 if tg_op='UPDATE' and (old.status<>'Odeme_Bekleniyor' or new.status<>'Havuzda_Guvenli') then return new; end if;
 select details->'points' into allowed from listings where id=new.listing;
 if jsonb_array_length(allowed)>0 and not (allowed ? new.place) then raise exception 'Satıcının belirlediği teslim noktalarından birini seçin.'; end if;
 return new;
end $$;
drop trigger if exists check_meeting on public.orders;
create trigger check_meeting before insert or update of status on public.orders for each row execute function public.check_meeting();

create or replace function public.discovery(actor uuid, action text, d jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare p profiles; result jsonb; target uuid; product uuid; w wanted; r listing_reports;
begin
 select * into p from profiles where id=actor;
 if not found or p.status<>'verified' or p.suspended then raise exception 'Doğrulanmış hesap gerekli.'; end if;
 if action='state' then
   return public.market(actor,action,d)||jsonb_build_object(
     'searches',coalesce((select jsonb_agg(s order by created_at desc) from searches s where member=actor),'[]'),
     'reads',coalesce((select jsonb_agg(token) from notice_reads where member=actor),'[]'),
     'watches',coalesce((select jsonb_object_agg(listing,watch) from favorites where member=actor),'{}'),
     'reported',coalesce((select jsonb_agg(listing) from listing_reports where member=actor),'[]'),
     'wanted',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('name',coalesce(pr.nickname,pr.display_name),'domain',pr.university_domain,
       'suggestions',coalesce((select jsonb_agg(l.id order by s.created_at desc) from suggestions s join listings l on l.id=s.listing join profiles u on u.id=l.owner
        where s.request_id=q.id and actor in(q.member,l.owner) and l.active and not l.hidden and not u.suspended and u.status='verified'),'[]'))
       order by q.created_at desc) from wanted q join profiles pr on pr.id=q.member where not q.closed and not pr.suspended and pr.status='verified'),'[]'));
 elsif action='dashboard' and p.admin then
   return public.market(actor,action,d)||jsonb_build_object('reports',coalesce((select jsonb_agg(rp order by resolved_at nulls first,created_at desc) from listing_reports rp),'[]'));
 end if;
 target:=(d->>'id')::uuid; product:=(d->>'listing')::uuid;
 if action in ('publish','editListing','favorite') then
   result:=public.market(actor,action,d);
   if action='favorite' then
     update favorites f set watch=jsonb_build_object('sale',l.sale,'rent',l.rent) from listings l where f.listing=product and f.member=actor and l.id=product;
   elsif d ? 'details' then
     update listings set details=d->'details' where id=(result->>'id')::uuid and owner=actor;
   end if;
   return result;
 elsif action='saveSearch' then
   perform 1 from profiles where id=actor for update;
   if (select count(*) from searches where member=actor)>=20 then raise exception 'En fazla 20 arama kaydedebilirsin.'; end if;
   insert into searches(member,label,filters) values(actor,d->>'label',d->'filters');
 elsif action='forgetSearch' then delete from searches where member=actor and id=target;
 elsif action='readNotices' then
   insert into notice_reads select actor,value from jsonb_array_elements_text(d->'tokens') on conflict do nothing;
 elsif action='watch' then
   update favorites f set watch=jsonb_build_object('muted',(d->>'muted')::boolean,'sale',l.sale,'rent',l.rent)
     from listings l where l.id=f.listing and f.member=actor and f.listing=product;
 elsif action='reportListing' then
   if not exists(select from listings where id=product and active and not hidden and owner<>actor) then raise exception 'Bu ilan bildirilemiyor.'; end if;
   insert into listing_reports(member,listing,reason,note) values(actor,product,d->>'reason',d->>'note');
 elsif action='resolveReport' and p.admin then
   select * into r from listing_reports where id=target and resolved_at is null for update;
   if not found then raise exception 'Bu bildirim zaten incelendi.'; end if;
   if (d->>'hide')::boolean then perform public.market(actor,'hide',jsonb_build_object('id',r.listing,'note',d->>'note')); end if;
   update listing_reports set moderator=actor,resolved_at=now(),decision=(case when (d->>'hide')::boolean then 'Gizlendi · ' else 'Kapatıldı · ' end)||(d->>'note') where id=target;
 elsif action='want' then
   perform 1 from profiles where id=actor for update;
   if (select count(*) from wanted where member=actor and not closed)>=5 or (select count(*) from wanted where member=actor and created_at>now()-interval '1 day')>=10 then raise exception 'En fazla 5 açık talep ve günde 10 talep oluşturabilirsin.'; end if;
   insert into wanted(member,title,category,campus,budget,course,body) values(actor,d->>'title',d->>'category',d->>'campus',(d->>'budget')::numeric,d->>'course',d->>'body');
 elsif action='closeWant' then update wanted set closed=true where id=target and (member=actor or p.admin);
 elsif action='suggest' then
   select * into w from wanted where id=target and not closed and member<>actor for update;
   if not found or not exists(select from listings where id=product and active and not hidden and owner=actor and category=w.category) then raise exception 'Uygun bir ilan seçin.'; end if;
   if (select count(*) from suggestions s join listings l on l.id=s.listing where request_id=target and l.owner=actor)>=3 then raise exception 'Bir talebe en fazla üç ilan önerebilirsin.'; end if;
   insert into suggestions(request_id,listing) values(target,product);
 else raise exception 'Bu işlem için yetkiniz yok.'; end if;
 return '{}';
end $$;
revoke all on function public.discovery(uuid,text,jsonb),public.check_meeting() from public,anon,authenticated;
grant execute on function public.discovery(uuid,text,jsonb) to service_role;
