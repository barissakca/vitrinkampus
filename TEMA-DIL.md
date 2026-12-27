# Vitrin Kampüs · Tema ve dil seçenekleri

13 Aralık 2026 · Üçüncü sürüm · [Yerel vitrin](http://127.0.0.1:3000)

## Kullanım

Üst menüdeki ay simgesi koyu modu, güneş simgesi açık modu açar. Dünya simgesinin yanındaki iki harf geçerli dili gösterir. Mobilde bu iki kontrol arama kutusunun yanındadır.

| Kod | Dil | Menüdeki karşılığı |
| --- | --- | --- |
| TR | Türkçe | Türkçe |
| EN | İngilizce | English |
| DE | Almanca | Deutsch |
| FR | Fransızca | Français |
| ES | İspanyolca | Español |
| RU | Rusça | Русский |
| JA | Japonca | 日本語 |
| ZH | Basitleştirilmiş Çince | 简体中文 |

İlk ziyarette Türkçe ve sıcak kırık beyaz tema açılır. Değişiklikler anında uygulanır. Tarayıcı, seçilen tema ve dili sırasıyla `vk-theme` ve `vk-language` çerezlerinde bir yıl saklar. Tercihler cihazlar arasında eşitlenmez. İstatistik çerezlerini reddetsen de seçtiğin tema ve dil korunur. Ayarları üst menüden değiştirebilirsin.

## Kapsam ve ek özellikler

- Vitrin, filtreler, ürün, satıcı, favoriler, sepet, ilan formu, mesajlaşma, kiralama takvimi, hesap ve yönetici ekranlarının arayüzü seçilen dili kullanır.
- Sekiz hazır ilanın başlık ve açıklamaları ile ürün nitelikleri yerelleştirildi. Dil değiştirince etkin filtre değerleri korunur. Tarih ve sayı biçimleri dile uyarlanır. Tüm fiyatlar Türk lirasıdır.
- [SSS](http://127.0.0.1:3000/sss) bölümündeki 13 soru ve yanıt seçili dilde aranır. [KVKK](http://127.0.0.1:3000/kvkk), [kullanıcı sözleşmesi](http://127.0.0.1:3000/kullanici-sozlesmesi) ve [çerez politikası](http://127.0.0.1:3000/cerezler) için diğer yedi dilde özet ve açılır Türkçe tam metin sunulur.
- Kullanıcıların kendi ilanları, yorumları, mesajları ve profil bilgileri özgün dilinde kalır. Dil seçimi yapay zekâ yanıtlarını veya harici e-posta içeriklerini çevirmez. Arayüz çevirileri yereldir ve API anahtarı gerektirmez.

## Doğrulama

- `npm.cmd run check` ve `npm.cmd run build` başarıyla tamamlandı.
- `npm.cmd test` ile 15 test geçti. Üç yeni test dil kodlarını, sözlüklerde eksik değerleri, SSS ve politika özetlerinin kapsamını denetler.
- Yerel demo çalışırken `npm.cmd run test:languages` Chrome üzerinden sekiz dilde 320, 390, 768, 1024 ve 1440 piksel genişlikleri kontrol eder. Ayrıca tema ve dilin yenileme sonrası korunması, filtre seçimi, oturum açıkken dar ekran menüsü, Almanca SSS araması ve Japonca özet kontrol edildi.
- `node tests/preview.mjs` ile Türkçe ürün ve satıcı sayfaları, yönetim ekranı, çerez tercihleri ve örnek yanıtla ilan öneri formu kontrol edildi. Canlı yapay zekâ servisine istek gönderilmedi.

Bu sürüm için ek veritabanı geçişi gerekmiyor. Kurulum adımları [README](README.md) dosyasında. Sunum yerel demoda çalışıyor.
