[Güncel sürüm raporu ve kurulum değişiklikleri](YENILIKLER.md) · Aşağıdaki bölüm ilk sürümü belgeler.

# Vitrin Kampüs · Teslim raporu

**13 Aralık 2026** · [Yerel demo](http://127.0.0.1:3000) · [Kurulum](README.md) · [Veritabanı](schema.sql)

## Teslim durumu

Next.js, TypeScript, Tailwind CSS ve Lucide ile çalışan bir kampüs pazarı geliştirildi. Yerel demo sekiz örnek ilanla açılır. Uygulamanın Supabase ve Groq bağlantı kodu yazıldı. Çalışma ortamında proje adresi, erişim anahtarları ve canlı sunucu ayarları bulunmadığı için uzak veritabanına şema uygulanmadı, Groq'a görsel gönderilmedi ve hedef alan adına yayın yapılmadı.

## İstenen işlevler

| Alan | Uygulama davranışı |
| --- | --- |
| Üyelik | Tarayıcı, sunucu ve Auth tetikleyicisi üniversite e-postasını denetler. Tam alan adı kaydedilir. E-posta değişikliğinde doğrulama sıfırlanır. |
| Öğrenci onayı | Ad soyad, T.C. kimlik numarası, öğrenci numarası, bölüm, telefon ve belge zorunlu. Başvuru beklemede başlar. Yönetici onaylayabilir veya reddedebilir. Tek tıkla onay geliştirme demosundaki yeni öğrenciyle sınırlı. |
| İlan ve kamera | Satış, günlük kiralama veya ikisi birlikte. İsteğe bağlı depozito notu, galeriden çoklu yükleme, kamera, önizleme, en fazla sekiz dosya ve bir dakikaya kadar MP4 desteği. |
| Rezervasyon | Takvim dolu günleri kapatır. Başlangıç ve bitiş dahil ücret hesaplanır. Sipariş oluşturulurken ve ödeme anında yeniden kontrol yapılır. İlan satırı ödeme boyunca kilitlenir. |
| Ödeme ve teslim | Kart veya kampüste teslim ve havale seçenekleri simüle edilir. Konum ve saat notu siparişte saklanır. Alıcı onayı sonrasında tutar sipariş başına bir kez cüzdana kaydedilir. |
| Groq | İlan kapağından kategori, başlık, açıklama, kozmetik puanı, satış ve kira önerileri alınabilir. Teslim ve iade fotoğrafları ayrı bir istekte kıyaslanır. Analiz kullanıcı isteğiyle çalışır. |
| Mesaj ve teklif | İlan bazlı birebir sohbet, günlük ücret veya satış tutarı üzerinden teklif, kabul, ret ve kabul edilen fiyatla ödeme. Açık konuşmalar üç saniyede bir yenilenir. |
| Profil | Cüzdan, aktif kiralamalar, sipariş geçmişi, karşılıklı yıldız değerlendirmesi, güven puanı ve ilanlar. |
| Ekip | Üst menü ve alt bilgiden ulaşılabilen [ekip sayfası](http://127.0.0.1:3000/ekip). Barış Ali Akça için istenen görev işlendi. Diğer iki ad ve tüm bölüm bilgileri verilmediği için yöneticiye düzenlenebilir alanlar sunuldu. Diğer iki görev örnek olarak seçildi. |

## Eklediğim özellikler

- **Favoriler ve arama** ile ilanı kaydetme, başlık, açıklama, kategori ve üniversite üzerinden arama. Eğik çizgi tuşu arama alanına odaklanır.
- **Filtreleme ve sıralama** ile fiyat aralığı, üniversite ve kozmetik duruma göre seçim. En yeni veya fiyata göre sıralama.
- **İlan yönetimi** ile aktif teslim süreci olmayan ilanı kaldırma ve ödeme bekleyen siparişi iptal etme.
- **Kimlik koruması** için başvuru metnini AES-256-GCM ile şifreleme, aynı T.C. kimlik numarasını tekrar kaydetmeyi önleyen anahtarlı özet ve fotoğrafları sunucuda yeniden kodlama. Belge erişimi inceleme bitince kapanır.
- **Yerel sunum modu** ile ayrı alıcı, satıcı, yönetici ve yeni öğrenci rolleri. Projeye özel kapak kolajı ve sekiz örnek ürün fotoğrafı üretildi.

## İş kuralları ve sınırlar

- Sipariş sırası `Odeme_Bekleniyor → Havuzda_Guvenli → Teslim_Edildi → Tamamlandi`. Bekleyen sipariş rezervasyon oluşturmaz. Günler İstanbul saatine göre, en çok 366 gün seçilir. Kiralamada satıcı teslim, kiracı iade fotoğrafını yükler. Son onay kiracıya aittir. Hasar raporu otomatik bir kesinti veya uyuşmazlık kararı üretmez.
- Güven puanı yeni öğrencide 50'den başlar. Tamamlanan işlem iki tarafa iki puan ekler. Değerlendirme karşı tarafa yıldız sayısının üç eksiği kadar etki eder. Aralık 0–100. Demo öğrencilerinin örnek puanları farklıdır.
- T.C. kimlik numarası için [MEB materyalinde açıklanan kontrol basamakları](https://orgm.meb.gov.tr/meb_iys_dosyalar/2026_03/69a9a76c5e460360202307_BILSEM_BILISIM_TEKNOLOJILERI_VE_YAZILIM_ALANI.pdf#page=43) denetlenir. Resmî nüfus kaydı sorgusu yapılmaz. Öğrencilik başvurusunu yönetici inceler.
- Gerçek kart, havale veya emanet para transferi yapılmaz. Cüzdan uygulama içi simülasyon bakiyesidir.
- Öğrenci belgeleri Groq analizine gönderilmez. İlan ve tutanak fotoğraflarının dış servise gönderimi analiz düğmesiyle başlar. Modelin fiyat ve hasar tahminleri insan kontrolü gerektirir.

## Test sonuçları

| Kontrol | Sonuç |
| --- | --- |
| TypeScript ve Next.js üretim derlemesi | Başarılı |
| PostgreSQL şema ve iş akışı testleri | 7/7 başarılı. Alan adı, onaysız kullanıcı, rol izinleri, çakışma, mükerrer ödeme, teklif, hibrit ilan, havale ve belge erişimi sınandı. |
| Chrome, 1440 × 1000 ve 390 × 844 | Masaüstü ve mobil vitrin kontrol edildi. Mobil giriş, favori, takvim, ödeme, fotoğraf yükleme, ilan yayımlama ve ekip sayfası geçti. |
| Yerel başvuru API'si | Geçersiz T.C. numarası reddedildi. Örnek başvuru şifrelenerek kaydedildi. Yönetici incelemesi, yetkisiz belge isteğinin reddi ve onay sonrası erişimin kapanması geçti. |

Testlerde bellek içi PostgreSQL ve örnek servisler kullanıldı. Aynı tarihlerde iki bekleyen sipariş ardışık olarak ödenmeye çalışıldı. Gerçek paralel bağlantı yük testi yapılmadı. Fiziksel kamera, gerçek Supabase Auth e-postası, uzak Storage politikaları ve Groq model yanıtı canlı cihaz veya servislerle ayrıca doğrulanmalı.

## Canlı kullanımdan önce

[Kurulum adımlarını](README.md) uygulayıp ilk yöneticiye yetki verin. Gerçek öğrenci bilgisi toplamadan önce veri toplama ihtiyacı, aydınlatma, saklama süresi, silme ve anahtar yönetimi süreçlerini belirleyin. Kullanılmayan veya süresi dolan özel dosyalar için otomatik temizlik henüz yok. Büyük kullanım hacminde ilan ve sohbet sonuçlarını sayfalayın, süreç içi istek sınırlarını ortak bir depoya taşıyın. Bu sürümde bildirimler ve sohbet güncellemeleri açık uygulamayla sınırlıdır.

