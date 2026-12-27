begin;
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
commit;
