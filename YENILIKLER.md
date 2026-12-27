# Vitrin Kampüs · İkinci sürüm

13 Aralık 2026 · [Vitrin](http://127.0.0.1:3000) · [Hakkımızda](http://127.0.0.1:3000/hakkimizda) · [Sıkça sorulan sorular](http://127.0.0.1:3000/sss)

## Yeni deneyim

- Ana zemin sıcak kırık beyaz, kartlar daha açık krem ve metinler koyu gri. Masaüstünde sol filtre alanı, küçük ekranlarda filtre düğmesi var. Bilgi sayfalarında filtreyi uygulamak vitrinde arama yapar. Satıcı sayfasında o kişinin ilanları süzülür.
- İlan tipi, kategori, fiyat, üniversite, ürün türü, marka, model, beden veya ölçü, renk ve kozmetik durum birlikte kullanılabilir. Durum seçenekleri yeni, az kullanılmış, iyi, kullanılmış ve kusurludur.
- Her ilanın `/urun/[id]`, her satıcının `/satici/[id]` adresi vardır. İlan açıklaması ve nitelikler ürün sayfasında ayrı gösterilir. Soru sahibi kendi yazısını silebilir. Satıcı yanıt verebilir ve yanıtını düzenleyebilir.
- Hesabım → Profilimi düzenle ile fotoğraf, benzersiz kullanıcı adı ve biyografi güncellenir. Ad ve soyad öğrenci doğrulamasında alınır. Üyelere ad ve soyadın baş harfi gösterilir. Satıcı profili yayındaki ilanları, güven puanını ve bağımsız yorumları gösterir.
- Her öğrenci aynı satıcıya bir profil değerlendirmesi bırakabilir veya güncelleyebilir. Puan ortalaması işlem güven puanından ayrıdır. Tamamlanmış alışverişi olanların değerlendirmeleri etiketlenir.
- Favoriler korundu. Sepetteki ürünlere tarih ve buluşma yeri ayrı ayrı seçilir. Ödemenin ardından ürün sepetten düşer. İlanın satış ve günlük kira bedeli aynı toplamda toplanmaz.
- İsteğe bağlı Groq analizi kapak fotoğrafı yüklenince marka, model, renk, ölçü, ürün türü, kategori, kozmetik durum, açıklama ve fiyat önerilerini forma yazar. Tahminler düzenlenebilir. Kişisel belge görselleri analiz rotasında kullanılmaz.
- Alt bilgiye Hakkımızda, ekip, 13 aranabilir soru ve cevap, [KVKK](http://127.0.0.1:3000/kvkk), [kullanıcı sözleşmesi](http://127.0.0.1:3000/kullanici-sozlesmesi), [çerez politikası](http://127.0.0.1:3000/cerezler) ve tercihleri değiştirme bağlantısı eklendi.

## Yönetim ve ek korumalar

**Yerel deneme** için Giriş yap → Deniz K. → Hesabım → Yönetici paneli yolunu izle. Üye ve ilan araması, hesap askıya alma ve geri açma, ilan gizleme ve geri yayımlama, öğrenci onayları, itirazlar ve son 20 yönetim kaydı burada. Yönetici gerekçesi kaydetmeden hesap veya ilan müdahalesi yapamaz. Özel kimlik belgesi ve T.C. numarası genel müşteri listesine eklenmedi.

**İtiraz** ödeme simülasyonu ile alıcı onayı arasında, iki taraftan biri tarafından sipariş başına bir kez açılabilir. İnceleme süresince aktarım durur. Taraf olmayan yönetici gerekçeli iptal veya devam kararı verir. Satışı iptal edilen ilan otomatik yeniden yayımlanmaz. Demo denemesi için Cem ile Ada'nın kamerasını satın alıp Deniz ile itirazı inceleyebilirsin. Gerçek tahsilat, sigorta ve ödeme garantisi sunulmaz.

**Kitle ölçümü** kabul sonrası başlar. Yönetici yalnızca son 30 güne ait tarayıcı sayısını, sayfa görüntülemelerini, mobil görüntülemeleri ve sayfa türlerine göre dağılımı görür. İstatistik tablosunda hesap, IP adresi, ürün kimliği, arama terimi ve tam URL tutulmaz. Tarayıcı kodu özetlenir. Ziyaretçi tercihini geri aldığında o anda geçerli koda bağlı istatistikler silinir. Bu ölçüm, farklı cihazlar kullanan tekil kişileri kesin olarak saymaz.

## Kurulum ve sınırlar

- Mevcut V1 Supabase kurulumunda yalnızca [002_market.sql](migrations/002_market.sql) bir kez çalıştırılır. Boş projede yalnızca [schema.sql](schema.sql) kullanılır. Önce yedek alın. Kurulum adımları [README](README.md) içinde.
- Çalışan yerel demo ve testler PostgreSQL uyumlu PGlite kullanır. Yeni kurulumda örnek ürünler ile örnek yorumlar yüklenir. Uzaktaki Supabase ve Groq servisleri için anahtar verilmedi. Hedef alan adına yayın yapılmadı.
- Hukuki metinler eğitim projesi için taslaktır. Canlı kullanım öncesinde işletmeci ve başvuru adresi için `NEXT_PUBLIC_DATA_CONTROLLER` ile `NEXT_PUBLIC_PRIVACY_CONTACT` ayarlanmalı. Kimlik toplama gerekliliği, saklama ve imha takvimi, hizmet sağlayıcıların veri bölgeleri, aktarım güvenceleri ve tarafların hukuki statüsü ayrıca incelenmeli. Bu değişkenler tek başına uyum sağlamaz.
- Kitle için eski kayıt temizliği yeni ölçüm veya geri alma sırasında çalışır. Hesap ve belge imhası için otomatik zamanlayıcı yok. Büyük kataloglarda tüm ilan ve yorumların tek yanıtta dönmesi yerine sunucuda sayfalama gerekir.

## Kontroller

TypeScript denetimi ve Next.js üretim derlemesi başarılı. 12 otomatik PostgreSQL ve uygulama testi geçti. Chrome'da masaüstü ve mobil yerleşim, filtre, profil ve ürün sayfaları, çerez kabulü, reddi ve geri alma test edildi. Ayrı yerel kopyada profil fotoğrafı, sepetten ödeme, iki farklı yorum türü, ilan yükleme, başvuru ve yönetici belge erişimi sınandı. Otomatik form doldurma ve düzenleme örnek Groq yanıtıyla doğrulandı. Gerçek modelin tanıma başarısı ve hesaplama doğruluğu ölçülmedi.

## Metin hazırlığında yararlanılan kaynaklar

- [Dolap kişisel veriler ve alt bilgi düzeni](https://dolap.com/kisisel-verilerin-korunmasi) sayfa organizasyonu için incelendi. İçerik Vitrin Kampüs'ün veri akışlarına göre yazıldı.
- [KVKK aydınlatma yükümlülüğü tebliği](https://www.kvkk.gov.tr/Icerik/4132/aydinlatma-yukumlulugunun-yerine-getirilmesinde-uyulacak-usul-ve-esaslar-hakkinda-teblig) ile [ilgili kişi başvuruları](https://www.kvkk.gov.tr/Icerik/2046/Ilgili-Kisiler-Tarafindan-Yapilan-Basvurularin-Cevaplanmasi-Yukumlulugu) bilgilendirme ve başvuru bölümlerinde dikkate alındı.
- [KVKK Çerez Uygulamaları Hakkında Rehber](https://kvkk.gov.tr/SharedFolderServer/CMSFiles/fb193dbb-b159-4221-8a7b-3addc083d33f.pdf) çerez seçimi ve geri alma akışı için kullanıldı.

