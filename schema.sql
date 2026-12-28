-- Vitrin Kampüs | Yeni Supabase projesinde tek işlem olarak çalıştırılır.
begin;
create function public.edu(e text) returns boolean language sql immutable set search_path='' as $$
 select coalesce(length(e)<=254 and lower(e) ~ '^[a-z0-9_+%-]+(\.[a-z0-9_+%-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+edu\.tr$',false)
$$;

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 university_domain text not null check(public.edu('a@'||university_domain)),
 display_name text not null default 'Öğrenci',
 status text not null default 'pending_verification' check(status in ('pending_verification','verified','rejected')),
 admin boolean not null default false, balance numeric(16,2) not null default 0 check(balance>=0),
 trust integer not null default 50 check(trust between 0 and 100), created_at timestamptz default now()
);
create table public.identities (
 id uuid primary key references public.profiles on delete cascade,
 encrypted text not null, fingerprint text not null unique, document text not null,
 submitted timestamptz not null default now(), reviewed_by uuid references public.profiles, reviewed_at timestamptz
);
create function public.sync_student() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not public.edu(new.email) then raise exception 'Yalnızca .edu.tr adresleri kabul edilir.'; end if;
 if tg_op='INSERT' then
   insert into public.profiles(id,university_domain) values(new.id,lower(split_part(new.email,'@',2)));
 elsif lower(old.email) is distinct from lower(new.email) then
   update public.profiles set university_domain=lower(split_part(new.email,'@',2)),status='pending_verification',admin=false where id=new.id;
   delete from public.identities where id=new.id;
 end if;
 return new;
end $$;
create trigger student_auth after insert or update of email on auth.users for each row execute function public.sync_student();
insert into public.profiles(id,university_domain) select id,lower(split_part(email,'@',2)) from auth.users where public.edu(email);

create table public.listings(
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.profiles,
 title text not null check(length(trim(title)) between 3 and 100), description text not null check(length(description) between 5 and 2000),
 category text not null check(category in ('Elektronik','Kitap','Ulaşım','Müzik','Ev & Yaşam','Spor & Kamp','Giyim','Diğer')),
 sale numeric(10,2) check(sale>0), rent numeric(10,2) check(rent>0), deposit text check(length(deposit)<=200),
 media text[] not null check(cardinality(media) between 1 and 8), condition smallint check(condition between 1 and 10),
 active boolean not null default true, created_at timestamptz not null default now(), check(sale is not null or rent is not null)
);
create index listing_feed on public.listings(active,created_at desc);
create table public.favorites(
 member uuid references public.profiles on delete cascade, listing uuid references public.listings on delete cascade,
 primary key(member,listing)
);
create table public.messages(
 id uuid primary key default gen_random_uuid(), listing uuid not null references public.listings,
 sender uuid not null references public.profiles, recipient uuid not null references public.profiles check(sender<>recipient),
 body text not null check(length(body)<=1000), kind text check(kind in ('sale','rent')), price numeric(10,2) check(price>0),
 decision text check(decision in ('accepted','rejected','used')), created_at timestamptz default now(),
 check((kind is null and price is null and length(trim(body))>0) or (kind is not null and price is not null))
);
create index msg_receiver on public.messages(recipient,created_at);
create index msg_sender on public.messages(sender,created_at);
create table public.orders(
 id uuid primary key default gen_random_uuid(), listing uuid not null references public.listings,
 buyer uuid not null references public.profiles, seller uuid not null references public.profiles check(buyer<>seller),
 kind text not null check(kind in ('sale','rent')), starts date, ends date,
 method text not null check(method in ('card','transfer')), place text not null check(place in ('Merkez Kütüphane Önü','Yemekhane Girişi','Öğrenci Merkezi')),
 note text check(length(note)<=250), total numeric(13,2) not null check(total>0),
 status text not null default 'Odeme_Bekleniyor' check(status in ('Odeme_Bekleniyor','Havuzda_Guvenli','Teslim_Edildi','Tamamlandi','Iptal')),
 offer uuid references public.messages, handover text, returned text, report text, created_at timestamptz default now(),
 check((kind='sale' and starts is null and ends is null) or (kind='rent' and starts is not null and ends between starts and starts+365 and ends is not null))
);
create index reservation on public.orders(listing,status,starts,ends);
create index buyer_orders on public.orders(buyer);
create index seller_orders on public.orders(seller);
create table public.ledger(
 order_id uuid primary key references public.orders, member uuid not null references public.profiles,
 amount numeric(13,2) not null check(amount>0), created_at timestamptz default now()
);
create table public.reviews(
 order_id uuid references public.orders, author uuid references public.profiles, target uuid not null references public.profiles,
 stars smallint not null check(stars between 1 and 5), primary key(order_id,author)
);
create table public.team(
 slot smallint primary key check(slot between 1 and 3), name text not null check(length(name) between 2 and 80),
 department text not null check(length(department) between 2 and 100), role text not null check(length(role) between 2 and 100)
);
insert into public.team values(1,'Barış Ali AKÇA','Ön-Yüz Yazılım Geliştirme','Ön-Yüz Yazılım Geliştirme'),
 (2,'Burak Göktuğ OKSUN','Ön-Yüz Yazılım Geliştirme','Ön-Yüz Yazılım Geliştirme'),(3,'Ahmet Behiç YAĞCI','Ön-Yüz Yazılım Geliştirme','Ön-Yüz Yazılım Geliştirme');

-- No client DML. Only the server may execute the transaction function.
do $$ declare n text; begin
 foreach n in array array['profiles','identities','listings','favorites','messages','orders','ledger','reviews','team'] loop
 execute format('alter table public.%I enable row level security',n);
 execute format('revoke all on public.%I from anon, authenticated, public',n);
 end loop;
end $$;
grant select on public.team to anon, authenticated;
create policy team_read on public.team for select using(true);
grant select on public.profiles,public.orders,public.messages,public.favorites,public.ledger,public.reviews,public.listings to authenticated;
create policy self_read on public.profiles for select to authenticated using(id=auth.uid());
create function public.verified() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join auth.users u using(id) where p.id=auth.uid() and p.status='verified' and public.edu(u.email) and u.email_confirmed_at is not null)
$$;
create policy listing_read on public.listings for select to authenticated using(public.verified() and (active or owner=auth.uid()));
create policy order_read on public.orders for select to authenticated using(public.verified() and auth.uid() in (buyer,seller));
create policy chat_read on public.messages for select to authenticated using(public.verified() and auth.uid() in (sender,recipient));
create policy favorites_read on public.favorites for select to authenticated using(public.verified() and member=auth.uid());
create policy balance_read on public.ledger for select to authenticated using(public.verified() and member=auth.uid());
create policy reviews_read on public.reviews for select to authenticated using(public.verified() and auth.uid() in (author,target));
-- identities has no client grants or policies. Media passes through authorized server handlers.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('student-docs','student-docs',false,5242880,array['image/jpeg']),
 ('market-media','market-media',false,20971520,array['image/jpeg','video/mp4','video/webm']),
 ('order-proof','order-proof',false,5242880,array['image/jpeg']);
create policy campus_private on storage.objects as restrictive for all to anon,authenticated
 using(bucket_id not in ('student-docs','market-media','order-proof'))
 with check(bucket_id not in ('student-docs','market-media','order-proof'));

-- V2 additions. Browser roles have no direct access to these tables.
alter table public.profiles add nickname text check(nickname ~ '^[a-zA-Z0-9_]{3,24}$'),
 add avatar text, add bio varchar(250), add suspended boolean not null default false;
create unique index profiles_nick on public.profiles(lower(nickname));
alter table public.listings add brand varchar(70), add model varchar(80), add product_type varchar(70),
 add color varchar(40), add size varchar(32), add hidden boolean not null default false;
alter table public.orders add issue varchar(500),add resolution varchar(500),add raised_by uuid references public.profiles;
create table public.cart(
 member uuid references public.profiles on delete cascade, listing uuid references public.listings on delete cascade,
 primary key(member,listing));
create table public.comments(
 id uuid primary key default gen_random_uuid(), author uuid not null references public.profiles,
 listing uuid references public.listings, seller uuid references public.profiles, stars smallint,
 body text not null check(length(trim(body)) between 2 and 700), reply text check(length(trim(reply)) between 2 and 700),
 created_at timestamptz not null default now(),
 check((listing is not null and seller is null and stars is null) or (listing is null and seller is not null and author<>seller and stars is not null and stars between 1 and 5)),
 unique(author,seller));
create index comment_item on public.comments(listing,created_at);
create index comment_seller on public.comments(seller,created_at);
create table public.visits(
 day date not null, visitor text not null, page text not null, device text not null, hits integer not null default 1,
 primary key(day,visitor,page,device));
create table public.moderation(
 id uuid primary key default gen_random_uuid(), moderator uuid references public.profiles, subject uuid not null, operation text not null,
 note text not null check(length(trim(note)) between 3 and 500), created_at timestamptz default now());
alter table public.cart enable row level security;
alter table public.comments enable row level security;
alter table public.visits enable row level security;
alter table public.moderation enable row level security;
revoke all on public.cart,public.comments,public.visits,public.moderation from public,anon,authenticated;
revoke select on public.listings from authenticated;
create or replace function public.verified() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join auth.users u using(id) where p.id=auth.uid() and p.status='verified' and not p.suspended and public.edu(u.email) and u.email_confirmed_at is not null)
$$;
alter table public.profiles add column if not exists banner text;
alter table public.listings add column if not exists sold boolean not null default false, add column if not exists deleted boolean not null default false;
update listings l set sold=true where not active and exists(select from orders o where o.listing=l.id and o.kind='sale' and o.status in ('Havuzda_Guvenli','Teslim_Edildi','Tamamlandi'));
alter table public.comments drop constraint if exists comments_check, drop constraint if exists comment_rating;
alter table public.comments alter column stars type numeric;
alter table public.comments add constraint comment_rating check(
 (listing is not null and seller is null and stars is null) or
 (listing is null and seller is not null and author<>seller and stars is not null and stars between 0.5 and 5 and mod(stars,0.5)=0));
create index if not exists completed_feedback on public.orders(buyer,seller,listing,kind) where status='Tamamlandi';
create or replace function public.market(actor uuid, action text, d jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 p profiles; l listings; o orders; m messages; target_id uuid; result jsonb; files text[]; path text;
 a date; b date; cost numeric; today date := (now() at time zone 'Europe/Istanbul')::date;
begin
 if action in ('visit','forget') then
   delete from visits where day<=today-30 or (action='forget' and visitor=d->>'visitor');
   if action='visit' then
     insert into visits(day,visitor,page,device) values(today,d->>'visitor',d->>'page',d->>'device')
      on conflict(day,visitor,page,device) do update set hits=visits.hits+1;
   end if;
   return '{}';
 end if;
 if action='team' then return (select jsonb_agg(t order by slot) from team t); end if;
 select pr.* into p from profiles pr join auth.users u using(id)
 where pr.id=actor and edu(u.email) and u.email_confirmed_at is not null and pr.university_domain=lower(split_part(u.email,'@',2));
 if p.id is null then raise exception 'E-posta doğrulaması gerekli.'; end if;
 if action='me' then return to_jsonb(p)||jsonb_build_object('submitted',exists(select from identities where id=actor)); end if;
 if p.suspended then raise exception 'Hesabınız askıya alındı.'; end if;
 if action='dashboard' and p.admin then
   return jsonb_build_object(
    'members',(select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'name',x.display_name,'nickname',x.nickname,'email',u.email,'admin',x.admin,'status',x.status,'suspended',x.suspended,'trust',x.trust,'created_at',x.created_at,'bio',x.bio,'avatar',x.avatar) order by x.created_at desc),'[]') from profiles x join auth.users u using(id)),
    'listings',(select coalesce(jsonb_agg(to_jsonb(x)||jsonb_build_object('name',pr.display_name,'domain',pr.university_domain) order by x.created_at desc),'[]') from listings x join profiles pr on x.owner=pr.id),
    'issues',(select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'title',y.title,'issue',x.issue,'buyer',x.buyer,'seller',x.seller,'role',case when x.raised_by=x.seller then 'Satıcı' else 'Alıcı' end)),'[]') from orders x join listings y on y.id=x.listing where x.issue is not null and x.resolution is null),
    'analytics',(select jsonb_build_object('unique',count(distinct visitor),'hits',coalesce(sum(hits),0),'mobile',coalesce(sum(hits) filter(where device='Mobil'),0)) from visits where day>today-30),
    'pages',(select coalesce(jsonb_agg(z order by z.hits desc),'[]') from (select page,sum(hits) hits from visits where day>today-30 group by page) z),
    'log',(select coalesce(jsonb_agg(z),'[]') from (select * from moderation order by created_at desc limit 20) z));
 elsif action in ('suspend','restore','hide','show','refund','resume') and p.admin then
   target_id:=(d->>'id')::uuid;
   if action in ('suspend','restore') then
     if action='suspend' and exists(select from orders where target_id in(buyer,seller) and status in ('Havuzda_Guvenli','Teslim_Edildi')) then raise exception 'Önce açık teslim işlemlerini sonuçlandırın.'; end if;
     update profiles set suspended=(action='suspend') where id=target_id and not admin and id<>actor;
   elsif action in ('hide','show') then
     update listings set hidden=(action='hide') where id=target_id and active;
   else
     update orders set resolution=d->>'note',status=case when action='refund' then 'Iptal' else status end
       where id=target_id and issue is not null and resolution is null and status in('Havuzda_Guvenli','Teslim_Edildi') and actor not in(buyer,seller);
   end if;
   if not found then raise exception 'Bu kayda müdahale edilemez.'; end if;
   if action='refund' and exists(select from orders where id=target_id and kind='sale') then
     update listings set sold=false where id=(select listing from orders where id=target_id);
   end if;
   insert into moderation(moderator,subject,operation,note) values(actor,target_id,action,d->>'note');
   return '{}';
 end if;
 if action='identity' and p.status<>'verified' then
   perform 1 from profiles where id=actor and status<>'verified' for update;
   if not found or not exists(select from storage.objects where bucket_id='student-docs' and name=d->>'document' and split_part(name,'/',1)=actor::text) then raise exception 'Belge bulunamadı.'; end if;
   insert into identities(id,encrypted,fingerprint,document) values(actor,d->>'encrypted',d->>'fingerprint',d->>'document')
    on conflict(id) do update set encrypted=excluded.encrypted,fingerprint=excluded.fingerprint,document=excluded.document,submitted=now(),reviewed_at=null,reviewed_by=null;
   update profiles set status='pending_verification',display_name=d->>'name' where id=actor;
   return '{}';
 end if;
 if action='queue' and p.admin then
   return coalesce((select jsonb_agg(to_jsonb(i)||jsonb_build_object('domain',pr.university_domain)) from identities i join profiles pr using(id) where pr.status='pending_verification' and i.id<>actor),'[]');
 elsif action='review' and p.admin and actor<>(d->>'id')::uuid then
   target_id:=(d->>'id')::uuid;
   perform 1 from profiles where id=target_id and status='pending_verification' for update;
   if not found then raise exception 'Başvuru güncellendi.'; end if;
   update identities set reviewed_at=now(),reviewed_by=actor where id=target_id and submitted=(d->>'submitted')::timestamptz and reviewed_at is null;
   if not found then raise exception 'Başvuru değişti. Yenileyin.'; end if;
   update profiles set status=case when d->>'approve'='true' then 'verified' else 'rejected' end where id=target_id;
   return '{}';
 elsif action='editTeam' and p.admin then
   update team set name=d->>'name',department=d->>'department',role=d->>'role' where slot=(d->>'slot')::int;
   return '{}';
 end if;
 if action='access' then
   path:=d->>'path';
   return to_jsonb(case d->>'bucket'
     when 'student-docs' then p.admin and exists(select from identities where document=path and reviewed_at is null)
     when 'market-media' then p.status='verified' and (p.admin or exists(select from profiles where (avatar=path or banner=path) and not suspended) or split_part(path,'/',1)=actor::text or exists(select from listings where path=any(media) and ((active and not hidden and exists(select from profiles where id=listings.owner and not suspended and status='verified')) or owner=actor or exists(select from orders where listing=listings.id and buyer=actor))))
     when 'order-proof' then p.status='verified' and exists(select from orders where actor in (buyer,seller) and path in (handover,returned))
     else false end);
 end if;
 if p.status<>'verified' then raise exception 'Önce öğrenci hesabınızı doğrulayın.'; end if;
 if action='banner' then
   path:=nullif(d->>'banner','');
   if path is not null and (path not like '%.jpg' or split_part(path,'/',1)<>actor::text or not exists(select from storage.objects where bucket_id='market-media' and name=path)) then raise exception 'Profil görseli geçersiz.'; end if;
   update profiles set banner=path where id=actor;
   return '{}';
 elsif action in ('editListing','relist','markSold','deleteListing') then
   select * into l from listings where id=(d->>'listing')::uuid and owner=actor and not deleted for update;
   if l.id is null or (l.hidden and action<>'deleteListing') then raise exception 'Yetkisiz işlem.'; end if;
   if exists(select from orders where listing=l.id and status in ('Odeme_Bekleniyor','Havuzda_Guvenli','Teslim_Edildi')) then raise exception 'Aktif sipariş var.'; end if;
   if action='deleteListing' then
     update listings set active=false,deleted=true where id=l.id;
     delete from favorites where listing=l.id;
   elsif l.sold and exists(select from orders where listing=l.id and kind='sale' and status='Tamamlandi') then raise exception 'İlan kapalı.';
   elsif action='markSold' then
     update listings set active=false,sold=true where id=l.id;
   elsif action='relist' then
     update listings set active=true,sold=false where id=l.id;
   else
     files:=array(select jsonb_array_elements_text(d->'media'));
     if not coalesce(files[1] like '%.jpg' or (files[1] like '/%.webp' and files[1]=any(l.media)),false)
      or exists(select from unnest(files) f where f is null or (not (f=any(l.media)) and (split_part(f,'/',1)<>actor::text or not exists(select from storage.objects where bucket_id='market-media' and name=f)))) then raise exception 'İlan görseli eksik.'; end if;
     update listings set title=trim(d->>'title'),description=trim(d->>'description'),category=d->>'category',
       sale=(d->>'sale')::numeric,rent=(d->>'rent')::numeric,deposit=d->>'deposit',media=files,condition=(d->>'condition')::int,
       brand=trim(d->>'brand'),model=trim(d->>'model'),product_type=trim(d->>'product_type'),color=trim(d->>'color'),size=trim(d->>'size') where id=l.id;
   end if;
   if action in ('markSold','deleteListing') then delete from cart where listing=l.id; end if;
   return jsonb_build_object('id',l.id);
 elsif action='profile' then
   path:=nullif(d->>'avatar','');
   if path is not null and (path not like '%.jpg' or not exists(select from storage.objects where bucket_id='market-media' and name=path and split_part(name,'/',1)=actor::text)) then raise exception 'Profil görseli geçersiz.'; end if;
   update profiles set nickname=nullif(trim(d->>'nickname'),''), avatar=path, bio=trim(d->>'bio') where id=actor;
   return '{}';
 elsif action='cart' then
   target_id:=(d->>'listing')::uuid;
   if d->>'remove'='true' then delete from cart where member=actor and listing=target_id;
   else
    if not exists(select from listings x join profiles pr on pr.id=x.owner where x.id=target_id and x.owner<>actor and x.active and not x.hidden and not pr.suspended and pr.status='verified') then raise exception 'Sepete eklenemiyor.'; end if;
    insert into cart values(actor,target_id) on conflict do nothing;
   end if;
   return '{}';
 elsif action='comment' then
   if d->>'listing' is not null then
     target_id:=(d->>'listing')::uuid;
     if not exists(select from listings x join profiles pr on x.owner=pr.id where x.id=target_id and (active or (sold and not deleted and exists(select from orders where listing=x.id and buyer=actor and status='Tamamlandi'))) and not x.hidden and not pr.suspended and pr.status='verified') then raise exception 'İlan kapalı.'; end if;
     insert into comments(author,listing,body) values(actor,target_id,trim(d->>'body'));
   else
     target_id:=(d->>'seller')::uuid;
     if not exists(select from profiles where id=target_id and not suspended and status='verified' and id<>actor) then raise exception 'Bu profili değerlendiremezsiniz.'; end if;
     insert into comments(author,seller,body,stars) values(actor,target_id,trim(d->>'body'),(d->>'stars')::numeric)
       on conflict(author,seller) do update set body=excluded.body,stars=excluded.stars,created_at=now(),reply=null;
   end if;
   return '{}';
 elsif action='reply' then
   update comments c set reply=trim(d->>'body') where c.id=(d->>'id')::uuid and (c.seller=actor or exists(select from listings where id=c.listing and owner=actor));
   if not found then raise exception 'Yalnızca satıcı yanıtlayabilir.'; end if;
   return '{}';
 elsif action='removeComment' then
   delete from comments where id=(d->>'id')::uuid and (author=actor or p.admin);
   if not found then raise exception 'Yorum silinemedi.'; end if;
   return '{}';
 end if;
 if action='state' then
   return jsonb_build_object(
    'cart',coalesce((select jsonb_agg(listing) from cart where member=actor),'[]'),
    'sellers',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.display_name,'nickname',s.nickname,'avatar',s.avatar,'banner',s.banner,'domain',s.university_domain,'bio',s.bio,'trust',s.trust,'since',s.created_at)) from profiles s where s.status='verified' and not s.suspended and (s.id=actor or exists(select from listings where owner=s.id))),'[]'),
    'comments',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('name',coalesce(pr.nickname,pr.display_name),'avatar',pr.avatar,'purchased',exists(select from orders purchase where purchase.buyer=c.author and (purchase.seller=c.seller or purchase.listing=c.listing) and purchase.status='Tamamlandi' and purchase.kind='sale'),'rented',exists(select from orders purchase where purchase.buyer=c.author and (purchase.seller=c.seller or purchase.listing=c.listing) and purchase.status='Tamamlandi' and purchase.kind='rent')) order by c.created_at desc)
       from comments c join profiles pr on pr.id=c.author where not pr.suspended and pr.status='verified' and (c.listing is null or exists(select from listings where id=c.listing and (active or (sold and not deleted and (owner=actor or exists(select from orders where listing=c.listing and buyer=actor and status='Tamamlandi')))) and not hidden))),'[]'),
    'items',coalesce((select jsonb_agg(to_jsonb(x)||jsonb_build_object('active',x.active and not x.hidden and not pr.suspended and pr.status='verified','name',coalesce(pr.nickname,pr.display_name),'domain',pr.university_domain,'trust',pr.trust) order by x.created_at desc)
     from listings x join profiles pr on pr.id=x.owner where (x.active and not x.hidden and not pr.suspended and pr.status='verified') or x.owner=actor or exists(select from orders where listing=x.id and buyer=actor) or exists(select from messages where listing=x.id and actor in(sender,recipient))),'[]'),
    'busy',coalesce((select jsonb_agg(jsonb_build_object('listing',listing,'starts',starts,'ends',ends)) from orders where kind='rent' and status in ('Havuzda_Guvenli','Teslim_Edildi','Tamamlandi') and ends>=today),'[]'),
    'favorites',coalesce((select jsonb_agg(listing) from favorites where member=actor),'[]'),
    'orders',coalesce((select jsonb_agg(to_jsonb(x)||jsonb_build_object('rated',exists(select from reviews where order_id=x.id and author=actor)) order by created_at desc) from orders x where actor in(buyer,seller)),'[]'),
    'messages',coalesce((select jsonb_agg(to_jsonb(x)||jsonb_build_object('peer',pr.display_name) order by x.created_at) from messages x join profiles pr on pr.id=case when x.sender=actor then x.recipient else x.sender end where actor in(sender,recipient)),'[]'));
 elsif action='publish' then
   files:=array(select jsonb_array_elements_text(d->'media'));
   if files[1] not like '%.jpg' or exists(select from unnest(files) f where split_part(f,'/',1)<>actor::text or not exists(select from storage.objects where bucket_id='market-media' and name=f)) then raise exception 'İlan görseli eksik.'; end if;
   insert into listings(owner,title,description,category,sale,rent,deposit,media,condition,brand,model,product_type,color,size)
    values(actor,d->>'title',d->>'description',d->>'category',(d->>'sale')::numeric,(d->>'rent')::numeric,d->>'deposit',files,(d->>'condition')::int,trim(d->>'brand'),trim(d->>'model'),trim(d->>'product_type'),trim(d->>'color'),trim(d->>'size')) returning * into l;
   return to_jsonb(l);
 elsif action in ('favorite','message','checkout','archive') then
   select * into l from listings where id=(d->>'listing')::uuid for update;
   if l.id is null or not l.active or l.hidden or not exists(select from profiles where id=l.owner and status='verified' and not suspended) then raise exception 'İlan kapalı.'; end if;
   if action='favorite' then
     delete from favorites where listing=l.id and member=actor;
     if not found then insert into favorites values(actor,l.id); end if;
   elsif action='archive' and actor=l.owner then
     if exists(select from orders where listing=l.id and status in ('Odeme_Bekleniyor','Havuzda_Guvenli','Teslim_Edildi')) then raise exception 'Aktif sipariş var.'; end if;
     update listings set active=false where id=l.id;
   elsif action='message' then
     target_id:=(d->>'recipient')::uuid;
     if (actor<>l.owner and target_id<>l.owner) or (actor=l.owner and (d->>'price' is not null or not exists(select from messages where listing=l.id and sender=target_id and recipient=actor))) then raise exception 'Alıcı geçersiz.'; end if;
     if (d->>'kind'='sale' and l.sale is null) or (d->>'kind'='rent' and l.rent is null) then raise exception 'Teklif türü geçersiz.'; end if;
     insert into messages(listing,sender,recipient,body,price,kind) values(l.id,actor,target_id,coalesce(d->>'body',''),(d->>'price')::numeric,d->>'kind');
   elsif action='checkout' and actor<>l.owner then
     if d->>'kind'='rent' then
       a:=(d->>'starts')::date; b:=(d->>'ends')::date; cost:=l.rent;
       if a is null or b is null or a<today or b<a or b>a+365 then raise exception 'Tarih aralığı geçersiz.'; end if;
     else cost:=l.sale; end if;
     if cost is null then raise exception 'Fiyat tanımlı değil.'; end if;
     if d->>'offer' is not null then
       select * into m from messages where id=(d->>'offer')::uuid and decision='accepted' and sender=actor and listing=l.id and kind=d->>'kind';
       if not found then raise exception 'Teklif geçersiz.'; end if;
       cost:=m.price;
     end if;
     if exists(select from orders where listing=l.id and status in ('Havuzda_Guvenli','Teslim_Edildi','Tamamlandi') and
       (kind='sale' or (a is null and (status<>'Tamamlandi' or ends>=today)) or (starts<=b and ends>=a))) then raise exception 'Ürün bu tarihlerde dolu.'; end if;
     insert into orders(listing,buyer,seller,kind,starts,ends,total,method,place,note,offer)
      values(l.id,actor,l.owner,d->>'kind',a,b,cost*coalesce(b-a+1,1),d->>'method',d->>'place',d->>'note',m.id) returning * into o;
     return to_jsonb(o);
   else raise exception 'Bu işlem yapılamaz.'; end if;
 elsif action='decide' then
   update messages set decision=case when d->>'accept'='true' then 'accepted' else 'rejected' end where id=(d->>'id')::uuid and recipient=actor and price is not null and decision is null;
   if not found then raise exception 'Teklif işlenemedi.'; end if;
 elsif action in ('issue','pay','cancel','deliver','return','finish','rate','report','proof') then
   select * into o from orders where id=(d->>'id')::uuid and actor in(buyer,seller) for update;
   if not found then raise exception 'Sipariş bulunamadı.'; end if;
   if o.issue is not null and o.resolution is null then raise exception 'İtiraz inceleniyor.'; end if;
   if action='issue' and o.status in ('Havuzda_Guvenli','Teslim_Edildi') and o.issue is null and length(trim(d->>'body')) between 5 and 500 then
     update orders set issue=trim(d->>'body'),raised_by=actor where id=o.id;
   elsif action='cancel' and actor=o.buyer and o.status='Odeme_Bekleniyor' then
     update orders set status='Iptal' where id=o.id;
   elsif action='pay' and actor=o.buyer and o.status='Odeme_Bekleniyor' then
     -- Serialize every settlement on the listing, including sale vs rental races.
     select * into l from listings where id=o.listing for update;
     if not l.active or l.hidden or o.starts<today or not exists(select from profiles where id=o.seller and status='verified' and not suspended) or
      exists(select from orders where listing=l.id and status in ('Havuzda_Guvenli','Teslim_Edildi','Tamamlandi') and
      (kind='sale' or (o.kind='sale' and (status<>'Tamamlandi' or ends>=today)) or (starts<=o.ends and ends>=o.starts))) then raise exception 'İlan veya tarihler artık uygun değil.'; end if;
     if o.offer is not null then
       update messages set decision='used' where id=o.offer and decision='accepted';
       if not found then raise exception 'Teklif kullanılmış.'; end if;
     end if;
     update orders set status='Havuzda_Guvenli' where id=o.id;
     delete from cart where listing=o.listing and (member=actor or o.kind='sale');
     if o.kind='sale' then update listings set active=false,sold=true where id=l.id; end if;
   elsif (action='deliver' and actor=o.seller and o.status='Havuzda_Guvenli') or
         (action='return' and actor=o.buyer and o.kind='rent' and o.status='Teslim_Edildi' and o.returned is null) then
     if o.kind='rent' then
       path:=d->>'path';
       if not exists(select from storage.objects where bucket_id='order-proof' and name=path and split_part(name,'/',1)=actor::text) then raise exception 'Tutanak fotoğrafı gerekli.'; end if;
     end if;
     if action='deliver' then update orders set status='Teslim_Edildi',handover=path where id=o.id;
     else update orders set returned=path where id=o.id; end if;
   elsif action='proof' and o.returned is not null then return to_jsonb(o);
   elsif action='report' and o.returned is not null then
     update orders set report=d->>'report' where id=o.id;
   elsif action='finish' and actor=o.buyer and o.status='Teslim_Edildi' and (o.kind='sale' or o.returned is not null) then
     insert into ledger(order_id,member,amount) values(o.id,o.seller,o.total);
     update orders set status='Tamamlandi' where id=o.id;
     perform 1 from profiles where id in(o.buyer,o.seller) order by id for update;
     update profiles set balance=balance+case when id=o.seller then o.total else 0 end,trust=least(100,trust+2) where id in(o.buyer,o.seller);
   elsif action='rate' and o.status='Tamamlandi' then
     target_id:=case when actor=o.buyer then o.seller else o.buyer end;
     insert into reviews values(o.id,actor,target_id,(d->>'stars')::int);
     update profiles set trust=greatest(0,least(100,trust+(d->>'stars')::int-3)) where id=target_id;
   else raise exception 'Sipariş durumu veya yetki uygun değil.'; end if;
 else raise exception 'Yetkisiz işlem.'; end if;
 return '{}';
end $$;
revoke all on function public.market(uuid,text,jsonb),public.sync_student() from public,authenticated,anon;
grant execute on function public.market(uuid,text,jsonb) to service_role;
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
create table if not exists public.basket_payments(
 id uuid primary key, buyer uuid not null references public.profiles,
 method text not null check(method in ('card','transfer')),
 total numeric(16,2) not null check(total>0), created_at timestamptz not null default now()
);
alter table public.basket_payments enable row level security;
revoke all on public.basket_payments from public,anon,authenticated;
alter table public.orders add column if not exists payment_id uuid references public.basket_payments;
create index if not exists orders_payment on public.orders(payment_id) where payment_id is not null;

-- One simulated payment. Per-item fulfillment and refunds remain independent.
create or replace function public.pay_basket(actor uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 line jsonb; ticket jsonb; payment uuid:=(d->>'payment')::uuid;
 amount numeric:=0; ids uuid[]:='{}'; product uuid;
begin
 if jsonb_typeof(d->'items') is distinct from 'array' or coalesce(jsonb_array_length(d->'items'),0)=0 then raise exception 'Ürün seç'; end if;
 if (select count(distinct (v->>'listing')::uuid) from jsonb_array_elements(d->'items') v)<>jsonb_array_length(d->'items') then raise exception 'Geçersiz sepet.'; end if;
 -- Consistent listing lock order prevents conflicting carts from locking in opposite order.
 for line in select v from jsonb_array_elements(d->'items') v order by (v->>'listing')::uuid loop
   product:=(line->>'listing')::uuid;
   perform 1 from listings where id=product for update;
   perform 1 from cart where listing=product and member=actor for update;
   if not found then raise exception 'Sepet değişti. Sayfayı yenileyin.'; end if;
   ticket:=public.market(actor,'checkout',jsonb_build_object(
     'listing',product,'kind',line->>'kind','method',d->>'method','place',line->>'place',
     'starts',line->>'starts','ends',line->>'ends','note',line->>'note'));
   if (ticket->>'total')::numeric*100 is distinct from (line->>'cents')::numeric then
     raise exception 'Fiyat değişti. Sepeti yenileyin.';
   end if;
   amount:=amount+(ticket->>'total')::numeric;
   ids:=array_append(ids,(ticket->>'id')::uuid);
 end loop;
 insert into basket_payments(id,buyer,method,total) values(payment,actor,d->>'method',amount);
 foreach product in array ids loop
   perform public.market(actor,'pay',jsonb_build_object('id',product));
 end loop;
 update orders set payment_id=payment where id=any(ids);
 return jsonb_build_object('payment',payment,'total',amount,'orders',ids);
end $$;
revoke all on function public.pay_basket(uuid,jsonb) from public,authenticated,anon;
grant execute on function public.pay_basket(uuid,jsonb) to service_role;
commit;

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

