# Vitrin Kampüs · İlan asistanı

13 Aralık 2026 · Sürüm 4.2 · [Yeni ilan sayfası](http://127.0.0.1:3000/ilan-ver)

## Model ve renk kontrolü

İlan analizi ilandaki tüm ürün fotoğraflarını iki ayrı Groq isteğinde inceler. İkinci istek ilk yanıtı görmeden ürünün üzerindeki yazıyı, logoyu ve renk bilgisini kontrol eder. İki istek de aynı modeli kullandığı için ikisinin aynı yanlışı yapması mümkündür. Tek analize göre daha fazla API kotası harcanabilir. Teslim ve iade fotoğraflarının karşılaştırması tek istekle çalışmaya devam eder.

- **Telefonlarda** tam model, renk, kapasite, kozmetik durum ve fiyat tahmin edilmez. İki okuma da telefon saptadığında **Model** ve **Renk** kısayollarıyla ilgili kutulara gidebilirsin. Cihaz ayarlarından model adını kontrol et. Kılıfsız gövdeyi gün ışığında incele. Ayar ekranının, IMEI veya seri numarasının fotoğrafını yükleme.
- **Diğer ürünlerde** model ve beden veya ölçü alanları ancak iki okumada da aynı etiket metni elde edilirse doldurulur. Siyah ile gri gibi kolay karışan tonlarda açık bir renk etiketi aranır. Modeli belirsiz elektronikler için otomatik fiyat önerisi verilmez.
- Marka, model, ürün türü, kategori veya kondisyonu değiştirirsen önceki tahmini fiyatlar kaldırılır. Elle yazdığın fiyatlar kalır. Telefonun modelini ve rengini girdiğinde otomatik açıklama, modelini girdiğinde başlık güncellenir. Elle düzenlediğin başlık ve açıklama korunur.
- Önceden yayınlanmış ilanlar değiştirilmez. Açık bir taslakta önceki önerileri güncellemek için **Ürünü analiz et** düğmesini kullan.

## Fotoğraftan ilan oluşturma

1. **İlan ver** ile tam sayfa editörü aç. Yerel demoda doğrulanmış örnek bir öğrenci hesabı seç.
2. **Yapay zekâ ile doldur** seçeneğini açıp fotoğraf yükle. Kota kullanımını azaltmak için fotoğrafları birlikte yükle. Tek bir analiz için seçeneği kapalı bırakıp **Ürünü analiz et** düğmesini kullanabilirsin.
3. Kamera, galeri veya sürükleyip bırakma ile en fazla sekiz dosya ekleyebilirsin. En az bir fotoğraf gerekir. JPEG, PNG, WebP ve 60 saniyeye kadar MP4 desteklenir. Dosya başına sınır 20 MB.
4. İlk fotoğraf kapak olur. Başka bir fotoğrafta **Kapak yap** ile seçimi değiştirebilirsin. Otomatik analiz açıksa fotoğraf eklemek veya kaldırmak tüm fotoğrafları yeniden analiz ettirir. Yalnızca kapak sırasını değiştirmek veya video eklemek yeni analiz başlatmaz. Videolar Groq’a gönderilmez.
5. Ürün analizini oku. Önerilen başlık, marka, model, ürün türü, renk, ölçü, kategori, kozmetik durum, açıklama, satış ve günlük kira fiyatını denetle. **Önerileri geri al** veya kapağı değiştirme işlemi elle yazdığın değerleri korur.
6. Satış, kiralama veya her ikisini seç. Kiralama için isteğe bağlı depozito notu girebilirsin. Önizleme ve bölüm işaretlerini kontrol edip **İlanı yayınla** düğmesine bas. Uygulama yeni ürünün sayfasını açar.

## Sınırlar

- Fiyatlar model tahminidir. Canlı piyasa verisi kullanılmaz. Fotoğraf, ürünün çalıştığını veya orijinal olduğunu kanıtlamaz. Okunamayan marka ve model bilgilerini kendin tamamla.
- Analiz metni satıcının incelemesine ayrılmıştır. Herkese gösterilen açıklama alanını ayrıca kontrol et. Analiz hata verirse formu elle doldurabilir veya yeniden deneyebilirsin.
- Taslak sayfa belleğinde tutulur. Kaydetmeden ayrılırken tarayıcı uyarı gösterebilir. Uygulama otomatik yayınlama yapmaz.
- Fotoğraflara kimlik, öğrenci belgesi, adres veya yüz ekleme. İsteğe bağlı analizde sunucu tüm ürün fotoğraflarını yeniden boyutlandırır ve Groq’a iletir. [Groq görsel sınırı](https://console.groq.com/docs/vision) nedeniyle birden sekize kadar fotoğraf kırpılmadan tek panoya yerleştirilir. Küçük etiketler için yakın çekim ekle. Özel öğrenci belgeleri bu amaçla kullanılamaz.

## Yapılandırma

Anahtar yalnız sunucudaki `GROQ_API_KEY` ortam değişkeninden okunur. Yerel geliştirmede proje kökündeki `.env.local` kullanılır. Bu dosyayı paylaşma. Yeni kopyaya kendi değerini [Groq'un ortam değişkeni rehberine](https://console.groq.com/docs/quickstart) göre tanımla. İstemciye açık `NEXT_PUBLIC_` öneki kullanma. Paylaşılmış anahtarları [Groq panelinden](https://console.groq.com/keys) yenile. Kaynak paketi gizli dosyayı içermez.

Analiz uç noktası doğrulanmış ve aktif hesap, aynı kaynaktan gelen istek ve kullanıcıya ait ilan fotoğrafı gerektirir. Kullanıcı başına dakikada altı analiz isteği sınırı sunucu sürecinin belleğinde tutulur. Birden çok sunucuya geçilirse ortak kota takibi gerekir. Yerel demoda hesaplar örnektir. Demoyu internet üzerinden erişime açma.

## Kontroller

- `npm.cmd run check`, `npm.cmd test` ve `npm.cmd run build` ile türleri, iş kurallarını ve derlemeyi doğrula.
- `npm.cmd run test:editor` yerel demo ve Chrome ile izin, mobil görünüm, kapak değişikliği, hata sonrası tekrar deneme, geri alma ve elle düzenleme akışlarını denetler. Groq yanıtını test sırasında taklit eder.
- Gerçek servis projenin örnek kulaklık fotoğrafının sekiz kopyasıyla denendi. Ayrı bir testte sekiz farklı renkli karenin tamamının panoda yer aldığı doğrulandı. Bu testler tanıma doğruluğunu ölçmez. Telefon kontrolü için iki okumanın da yanlışlıkla gri iPhone 14 Pro bildirdiği örnek yanıtlarla test yapıldı. Kullanıcı yüklemeleri test için kullanılmadı.
- `npm.cmd run test:languages` ile sekiz dili kontrol edebilirsin. `npm.cmd run test:browser` örnek ilan ve sipariş oluşturduğu için temiz bir test ortamında kullanılmalıdır.


