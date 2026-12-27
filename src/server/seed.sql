insert into auth.users(id,email) values
('10000000-0000-4000-8000-000000000001','deniz@ogr.itu.edu.tr'),
('10000000-0000-4000-8000-000000000002','ege@boun.edu.tr'),
('10000000-0000-4000-8000-000000000003','ada@ogr.metu.edu.tr'),
('10000000-0000-4000-8000-000000000004','cem@anadolu.edu.tr'),
('10000000-0000-4000-8000-000000000005','demo@ogr.itu.edu.tr');
update profiles set status='verified', trust=95,display_name=case right(id::text,1) when '1' then 'Deniz K.' when '2' then 'Ege A.' when '3' then 'Ada Y.' else 'Cem U.' end where right(id::text,1)<>'5';
update profiles set admin=true where right(id::text,1)='1';
insert into listings(owner,title,description,category,sale,rent,media,condition,created_at)
select ('10000000-0000-4000-8000-00000000000'||u)::uuid,t,descr,c,s,r,array['/'||i||'.webp'],score,now()-i*interval '1 hour' from (values
(0,1,'Sony WH-1000XM4 Kulaklık','Gürültü engelleme özelliği çalışıyor. Kılıfı ve şarj kablosuyla birlikte.','Elektronik',4250,null,9),
(1,2,'28 Jant Şehir Bisikleti','Sepet ve kilit dahil. Kampüs içinde günlük kullanım için ideal.','Ulaşım',null,120,8),
(2,3,'Fujifilm X-T30 + 18-55mm','İki pil ve hafıza kartı dahil. Lens ve gövde temiz.','Elektronik',24500,450,9),
(3,4,'Mühendislik Ders Kitapları','Fizik, lineer cebir ve analiz için dört İngilizce kaynak.','Kitap',750,null,8),
(4,2,'Akustik Gitar','Yeni teller ve taşıma çantası ile birlikte veriyorum.','Müzik',3200,90,8),
(5,3,'14 inç Dizüstü Bilgisayar','16 GB RAM, 512 GB SSD. Adaptör dahil.','Elektronik',15400,null,9),
(6,4,'İki Kişilik Kamp Çadırı','Çift katmanlı hafif çadır. Kazıklar ve çanta dahil.','Spor & Kamp',null,150,8),
(7,1,'Ayarlanabilir Masa Lambası','Sarı metal gövde, LED ampulle birlikte.','Ev & Yaşam',390,null,9)
) x(i,u,t,descr,c,s,r,score);
update listings set id=('20000000-0000-4000-8000-00000000000'||substring(media[1] from 2 for 1))::uuid;
update listings x set brand=b,model=m,color=c,size=s,product_type=t from (values
('/0.webp','Sony','WH-1000XM4','Siyah','','Kulaklık'),
('/1.webp','Bisan','City','Yeşil','28 jant','Bisiklet'),
('/2.webp','Fujifilm','X-T30','Gümüş','','Fotoğraf makinesi'),
('/3.webp','Pearson','Mühendislik seti','Çok renkli','','Ders kitabı'),
('/4.webp','Yamaha','F310','Kahverengi','4/4','Akustik gitar'),
('/5.webp','Asus','Vivobook','Gümüş','14 inç','Bilgisayar'),
('/6.webp','Quechua','MH100','Turuncu','2 kişilik','Çadır'),
('/7.webp','IKEA','Tertial','Sarı','','Masa lambası')) v(f,b,m,c,s,t) where x.media[1]=v.f;
update profiles set nickname=case right(id::text,1) when '1' then 'denizkampus' when '2' then 'egepedal' when '3' then 'adakadraj' when '4' then 'cemkitap' end;
insert into comments(author,listing,body,reply) values ('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000000','Kütüphane önünde deneyebilir miyim?','Tabii, hafta içi ders çıkışında buluşabiliriz.');
insert into comments(author,seller,body,stars) values ('10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','Sorularıma hızlı döndü, ürünün durumunu detaylı anlattı.',5);
