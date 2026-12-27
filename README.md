# Vitrin Kampüs

**Sürüm 4.2** · [Yeni ilan sayfası](http://127.0.0.1:3000/ilan-ver) ayrı bir adres üzerinden açılır. Fotoğraftan otomatik doldurma, iki aşamalı görsel kontrol, telefonlarda model ve renk girişi ve sunucu ayarları için [ilan asistanı rehberine](ILAN-ASISTANI.md) bakın.

Öğrencilerin kampüste ikinci el ürün satabildiği ve günlük kiralama yapabildiği Next.js uygulaması. Hedef adres `vitrinkampus.barisaliakca.com.tr`. [Üçüncü sürüm raporu](TEMA-DIL.md) tema ve dil ayarlarını, [ikinci sürüm raporu](YENILIKLER.md) pazaryeri ve yönetim ekranlarını anlatır. V1 veritabanında önce migrations/002_market.sql dosyasını çalıştırın. Mevcut V2 ve V3 kurulumlarında mesajların okunma bilgisi için [003_chat.sql](migrations/003_chat.sql) dosyasını uygulayın. Mevcut kurulumlarda kişisel vitrin için [004_profile.sql](migrations/004_profile.sql) dosyasını çalıştırın. Mevcut veritabanlarında 004 sonrasında [005_storefront.sql](migrations/005_storefront.sql) dosyasını uygulayın. Tema ve dil seçenekleri için veritabanı değişikliği gerekmez.

## Yerel sunum

Node.js 22.18 veya üzeri gerekir. Geliştirme Node.js 24 ile yapıldı. Mevcut çalışma klasöründe bağımlılıklar ve yerel demo ayarı hazır. Yeni kopyada PowerShell ile aşağıdaki komutları çalıştırın.

```powershell
npm.cmd ci
if (!(Test-Path .env.local)) {
  (Get-Content .env.example).Replace('DEMO_MODE=false','DEMO_MODE=true') | Set-Content .env.local
}
npm.cmd run dev
```

[Yerel vitrin](http://127.0.0.1:3000) ve [ekip](http://127.0.0.1:3000/ekip) sayfaları aynı uygulamadadır. `DEMO_MODE=true` yalnızca geliştirmede, Supabase URL'si boşken ve yerel adresle çalışır. Demo PGlite üzerinde PostgreSQL çalıştırır. Auth ve Storage servisleri için yerel taklit tabloları ve bellekte tutulan dosyalar kullanır. Sunucu yeniden başlatıldığında değişiklikler sıfırlanır. Gerçek bilgi veya öğrenci belgesi yüklemeyin.

1. **Giriş yap** menüsünden **Yeni öğrenci** hesabını seçin. **Hesabım** içinde **Hesabı Doğrula (Demo Modu)** ile devam edin. Yönetici incelemesini denemek için bu düğmeyi kullanmadan örnek başvuru da gönderebilirsiniz.
2. İkinci bir tarayıcı profilinde **Deniz K.** ile giriş yapın. **Hesabım → Yönetici paneli → Başvurular** sayfasında başvuruları, **Ekibimiz** sayfasında ekip kartlarını yönetin.
3. Bir kiralama için **Cem U.** ile bisikleti seçin. Tek günlük kiralama için aynı güne iki kez tıklayın. **Ege A.** satıcı hesabından teslim fotoğrafı yükleyip teslimi işaretleyin. Cem ile iade fotoğrafını yükleyip işlemi tamamlayın. Ege'nin cüzdanını kontrol edin.
4. Pazarlık için ilan içinden teklif gönderin. Satıcının mesaj kutusundan kabul edin. Alıcının mesajındaki **Teklifle devam et** düğmesi kabul edilen fiyatı uygular.

## Toplu ödeme ve üniversite girişi

005 sürümü kurulu bir proje için [006_basket.sql](migrations/006_basket.sql) dosyasını çalıştırın. 006 kuruluysa uygulamayı güncellemeden önce [007_discovery.sql](migrations/007_discovery.sql) dosyasını çalıştırın. Temiz kurulumda schema.sql yeterli. Ödeme simülasyonu seçili ürünlerin hepsini tek veritabanı işleminde onaylar. Tutarlar kuruş cinsinden karşılaştırılır. Satıcı, tarih, buluşma noktası, teslim ve iade takibi her siparişe aittir. Ortak ödeme numarası alıcının siparişlerinde görünür. Gerçek para çekilmez.

Canlı giriş parolasızdır. Kayıtta ve her yeni oturumda .edu.tr e-posta adresi ve tek kullanımlık kod istenir. Sunucu, e-posta alanının MX kaydını kontrol eder. Barındırma ortamında DNS sorgularına izin verin. Bir posta kutusuna erişim aktif öğrencilik kanıtı sayılmaz. Öğrenci belgesi ve yönetici incelemesi devam eder. Önceden açık oturumlar için yeniden kod gerekir.

Yerel örnek hesaplar yalnızca geliştirme modunda, DEMO_MODE=true ve Supabase bağlantısı yokken açıktır. Bu modda kod gönderilmez. Test için ayrı bir Supabase projesi ve size ait posta kutusu kullanın.

Gerçek üniversite adreslerine gönderim için Supabase Auth içindeki SMTP ayarlarını etkinleştirin. Örneğin Resend'de bir gönderici alanını doğrulayın ve [Resend SMTP bilgilerini](https://resend.com/docs/send-with-smtp) Supabase'e girin. SMTP parolasını istemciye veya Git'e eklemeyin. Gönderen adresi doğrulanan alan adında olmalıdır. Sağlayıcıda gönderim ve doğrulama hız sınırlarını ayarlayın. Uygulamanın işlem belleğindeki sınırları sunucular arasında paylaşılmaz.

## Supabase bağlantısı

1. Bu uygulama için ayrılmış **yeni ve boş** bir Supabase projesinde SQL Editor ile [schema.sql](schema.sql) dosyasını bir defa çalıştırın. Dosya tek işlem içerir. Tekrar çalıştırılacak bir güncelleme betiği değildir. Mevcut başka uygulamaların Auth kullanıcılarıyla paylaşmayın. `src/server/local.sql` ve `seed.sql` sadece yerel testler içindir.
2. Supabase Auth içinde e-posta sağlayıcısını ve **Confirm email** ayarını açın. **Magic link or OTP** ve **Confirm sign up** şablonlarının ikisine de [kod şablonunu](docs/kampus-kod.html) yerleştirin. Kod uzunluğunu 6 hane, geçerliliği 600 saniye, tekrar gönderim aralığını en az 60 saniye yapın. Site URL alanına uygulama adresini girin. [Supabase e-posta kodları](https://supabase.com/docs/guides/auth/auth-email-passwordless) ve [SMTP ayarları](https://supabase.com/docs/guides/auth/auth-smtp) kurulum ayrıntılarını açıklar.
3. [.env.example](.env.example) değişkenlerini yerel çalışmada `.env.local` içine, dağıtımda sunucunun gizli ortam ayarlarına tanımlayın. `NEXT_PUBLIC_SITE_URL` tarayıcıdaki kökenle birebir aynı olmalı, sonunda eğik çizgi bulunmamalı. Yerelde `http://127.0.0.1:3000`, hedef sunucuda `https://vitrinkampus.barisaliakca.com.tr` kullanın.
4. `DEMO_MODE=false` yapın. `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ve `SUPABASE_SERVICE_ROLE_KEY` değerlerini aynı projeden alın. Servis anahtarı yalnızca sunucuda kalır. `IDENTITY_KEY` için 32 rastgele baytı 64 onaltılık karakter halinde üretin. Anahtarı güvenle yedekleyin. Değiştirmeden önce şifreli kayıtları yeni anahtara taşıyın.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

5. Groq analizleri için `GROQ_API_KEY` ve hesabın desteklediği çoklu görsel girişli `GROQ_VISION_MODEL` değerini yapılandırın. Varsayılan seçim [Groq görsel model belgesine](https://console.groq.com/docs/vision) göre `qwen/qwen3.8-27b`. Anahtar yokken manuel ilan oluşturma ve tutanak fotoğrafları çalışır.
6. E-posta doğrulaması tamamlanmış güvenilir ilk yöneticinin kullanıcı UUID'sini Auth ekranından alın. Aşağıdaki örnekteki sıfırlı UUID'yi bu değerle değiştirerek SQL Editor üzerinde çalıştırın. Yöneticinin kendi başvurusuna onay vermesi engellenmiştir. Yönetici ataması otomatik öğrenci doğrulaması sağlamaz. Yönetici için de pazara erişim isteniyorsa ikinci bir güvenilir yönetici ilk başvuruyu incelemelidir.

```sql
update public.profiles p set admin=true
from auth.users u
where p.id=u.id and u.email_confirmed_at is not null
  and u.id='00000000-0000-0000-0000-000000000000'::uuid
returning p.id, p.university_domain;
```

7. Ortamı ayarladıktan sonra `npm run build` ve `npm start` ile Node.js sunucusunu çalıştırın. HTTPS ve alan adı yönlendirmesini yapılandırın. Kamera için HTTPS veya localhost gereklidir. Yüklemeler Next.js sunucusundan geçtiği için sunucu ve ters vekil istek limitlerinin 20 MB dosya ve form ek yükünü karşılaması gerekir.

## Doğrulama

- `npm run check` TypeScript denetimini çalıştırır.
- `npm test` yeni bir bellek veritabanı kurup SQL davranışını sınar.
- `npm run test:browser` temiz bir yerel demo ve kurulu Chrome gerektirir. Yalnızca yerel örnek hesaplarla kullanın. Demo verilerini değiştirir. Sonuç görselleri `test-results/` dizinine yazılır. Sonrasında demoyu yeniden başlatın.

## Kod haritası

| Dizin veya dosya | İçerik |
| --- | --- |
| `src/app` | Ana sayfa, ekip sayfası, stil ve uygulama simgesi |
| `src/app/api` | Oturum, pazar, özel medya ve Groq sunucu rotaları |
| `src/components` | Vitrin, hesap, kamera, takvim, sipariş ve sohbet arayüzleri |
| `src/lib/common.ts` | E-posta, kimlik kontrolü, tarih, fiyat ve veri tipleri |
| `src/server` | Supabase istemcisi, kimlik şifreleme, yükleme denetimi ve yerel demo |
| `schema.sql` | Tablolar, roller, tetikleyici, erişim politikaları ve işlem fonksiyonu |
| `public` | Bu proje için üretilmiş kapak kolajı ve sekiz ilan görseli |
| `tests` | PostgreSQL ve Chrome senaryoları |


## Kampüste arama ve talepler

Üniversite filtresinin kaynağı [e-Devlet üniversite dizini](https://www.turkiye.gov.tr/universite-hizmet-listesi) ve eklenen Millî Savunma Üniversitesidir. [Eşleme dosyası](src/lib/universities.ts) e-posta doğrulamasından bağımsızdır. Yeni yerleşke adları ilanlardan gelir. Teslim noktaları sipariş oluşturulurken ve ödeme onaylanırken kontrol edilir.

Bildirim zili, hesapta kayıtlı kriterlerle eşleşen yeni aktif ilanları, favoriye ekleme veya takibi yeniden açma fiyatının altına inen ürünleri ve açık taleplere verilen önerileri gösterir. Güncel sonuçlar oturum açıkken yenilenir. Okundu kayıtları hesapta tutulur. İlan kapanınca ilgili eşleşme listeden kalkar. Bildirimler için e-posta hizmeti gerekmez.

Aranıyor panosuna /araniyor yolundan erişilir. Hesap başına 20 arama, 5 açık talep, günde 10 yeni talep ve satıcı başına aynı talebe 3 öneri sınırı vardır. Şikâyetler yönetici panelinden gerekçeli olarak sonuçlandırılır.

Yerel sunucu çalışırken Chrome akışını **node tests/discovery-browser.mjs** ile sınayın. Test, canlı demo durumunu yalnızca okur ve senaryolar için ayrı bellek içi veritabanı kullanır.
