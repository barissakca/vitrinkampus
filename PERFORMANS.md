# Vitrin Kampüs performans raporu

## İlk açılış

| Ölçüm | Önce | Sonra |
|---|---:|---:|
| Terminalde ilk market GET · iki tur | 5.700 / 5.000 ms | 478 / 706 ms |
| Terminalde ilk tercihler POST · iki tur | 5.600 / 4.900 ms | 477 / 704 ms |
| İlk market GET · Chrome | 8.239 ms | 3.669 ms |
| İlk ilan kartı · sayfaya girişten itibaren | 26,12 sn | 23,23 sn |
| İlk ilan kartı · sunucu süreci başlangıcından | 28,33 sn | 25,73 sn |
| Ürün başlığı görünür olana kadar | 4,94 sn | 4,33 sn |
| Ana sayfaya dönüşte ilk kart | 1,86 sn | 1,92 sn |
| Ana sayfaya dönüşte market GET · Chrome | 159 ms | 67 ms |
| Her sayfa açılışında market GET sayısı | 2 | 1 |

Terminaldeki ilk market süresi ortalama %88,9 azaldı. Chrome aynı isteği yaklaşık %55 daha kısa sürede tamamladı. Tarayıcı süresi isteğin başlamasından yanıtın bitimine kadar ölçüldü. Eşzamanlı iki isteğin uzun olanı alındı. İlanların görünmesi ilk sayfa derlemesini, JavaScript ve React işlemlerini de içeriyor. Bu ölçüm LCP değildir. Ana sayfaya sıcak dönüşte 56 ms gerileme var. İki turla küçük farkların kalıcı olduğu söylenemez.

## GET /api/market yük testi

| Eşzamanlı istek | İstek / sürüm | p50 ms önce → sonra | p95 ms önce → sonra | İstek/sn önce → sonra |
|---:|---:|---:|---:|---:|
| 1 | 80 | 37,5 → 38,1 | 47 → 57,3 | 26,0 → 25,3 |
| 5 | 240 | 156,7 → 131,1 | 215,5 → 192,4 | 30,8 → 37,1 |
| 15 | 240 | 451,0 → 353,7 | 540,1 → 445,7 | 32,6 → 41,7 |
| 30 | 240 | 891,1 → 756,3 | 1.014,8 → 844,2 | 33,0 → 40,5 |

Her değer iki tamamlanan turun ortalamasıdır. p95 her turda yanıtların %95'inin altında kaldığı eşiktir. Tekli istekte p95 kötüleşti. Yük arttıkça sonuçlar iyileşti.

## Test koşulları

Windows, Chrome, 1440 × 900, Next.js 16.5.1, Webpack geliştirme modu, PGlite ve 24 örnek ilan kullanıldı. Her turda yeni proje kopyası ve boş Next.js önbelleğiyle başlandı. İlk ziyaret, ürün ziyareti ve ana sayfaya dönüş aynı oturumda ölçüldü. Kesilen turlar hariç tutuldu. İkinci son ölçüm ayrı çalıştırıldı. Ölçüm sonrasında test ortamındaki modül çözümlemesi için aynı dosyaya giden import yolu düzeltildi.

Her turda 20 ısınma isteği ardından 400 ölçümlü istek gönderildi. 1.600 ölçümlü istekte hata görülmedi. HTTP yanıtı, ilan sayısı ve beklenen kullanıcı kimliği kontrol edildi. Dört demo hesabı ve misafir sırayla kullanıldı. 30 eşzamanlı istek 30 ayrı kullanıcı anlamına gelmiyor. Canlı Supabase, ödeme, dosya yükleme ve dış yapay zekâ servisleri ölçülmedi.

## Değişiklikler

1. Demo veritabanı geliştirme sunucusu başlarken arka planda hazırlanıyor. Son iki turda 2.197 ve 3.269 ms süren hazırlık ilk istekle paylaşılıyor. Güncel şemaya eski güncellemelerin tekrar uygulanması kaldırıldı.
2. React Strict Mode açık kaldı. İlk okuma ve arka plan yenilemeleri sürmekte olan isteği paylaşıyor. Kullanıcı değişiklikleri sonrası yeni veri isteniyor. Mesaj sayacının ayrı sorgusu korundu.
3. Demo hesap, ilan ve ekip sorguları tek veritabanı çağrısında toplandı. Aynı demo hesabının eşzamanlı okumaları birleştirildi. Tamamlanmış kişisel yanıtlar önbelleğe alınmıyor.
4. Yönetim, giriş, ekip ve bilgi ekranları ihtiyaç anında yükleniyor. İlk sayfadaki açılmış JavaScript boyutu yaklaşık 413 KB azaldı.

## Tekrarlama

Chrome kurulu ve 3179 portu boşken proje kökünde **node tests/performance.mjs current** çalıştırılabilir. Test kendi geçici demo kopyasını oluşturur. [Ham ölçümler](performans-verileri.json) tarayıcı süreleri ve yük testi yüzdeliklerini içerir.
