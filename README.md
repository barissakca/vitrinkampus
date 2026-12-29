# Vitrin Kampüs

## 1. Proje Özeti
**Vitrin Kampüs**, üniversite öğrencilerinin yalnızca `.edu.tr` e-posta doğrulamasıyla katılabildiği, kampüs içi ikinci el ürün satışı ve günlük kiralama yapabildiği dinamik bir web uygulamasıdır. İlan oluşturma sürecinde yapay zeka destekli fotoğraf analizi, satıcı-alıcı mesajlaşması ve fiyat teklifi (pazarlık), sepet/toplu ödeme simülasyonu, teslim/iade tutanak takibi, "Aranıyor" talep panosu, kayıtlı arama ve fiyat düşüş bildirimleri sunar.

- **Canlı Web Sitesi:** https://vitrinkampus.vercel.app
- **Kaynak Kod Deposu:** https://github.com/barissakca/vitrinkampus
- **Ekip Sayfası:** https://vitrinkampus.vercel.app/ekip

---

## 2. Teknoloji Yığını
- **Dil & Çatı:** TypeScript 5.9, Next.js 16.5 (App Router, `--webpack`), React 19.2
- **Stil & Arayüz:** Tailwind CSS v4, katmanlı özel CSS (varsayılan koyu tema + açık tema desteği), `lucide-react`, `@fontsource-variable/manrope`
- **Veritabanı & Kimlik Doğrulama:** Supabase (PostgreSQL, Row Level Security, PL/pgSQL RPC fonksiyonları, Passwordless `.edu.tr` 6 haneli OTP Auth, özel Storage bucket'ları)
- **Yerel Demo Veritabanı:** `@electric-sql/pglite` (tarayıcı/sunucu kurulumu gerektirmeyen bellek içi PostgreSQL)
- **Harici Servis & API'ler:** Groq Vision API (`groq-sdk`, model: `qwen/qwen3.8-27b`) ile ilan fotoğrafından otomatik bilgi çıkarımı ve teslim/iade tutanak karşılaştırması; SMTP (Gmail / Resend) ile 6 haneli `.edu.tr` doğrulama kodu gönderimi; `sharp` ile görsel işleme; `zod` ile sunucu girdi doğrulaması
- **Barındırma & Yayın:** Vercel (Next.js production) + Supabase Cloud (`eu-central-1`)

---

## 3. Gereksinimler
- **Node.js:** `22.18.0` veya üzeri (geliştirme Node.js 24 ile yapılmıştır)
- **Paket Yöneticisi:** `npm` (Node.js ile birlikte gelir)
- **Opsiyonel:** Tarayıcı otomasyon testleri için Google Chrome (`playwright-core`)

---

## 4. Kurulum Adımları
Projeyi yerel bilgisayarınızda çalıştırmak için proje kök dizininde aşağıdaki komutları çalıştırın:

```powershell
npm ci
```

Yerel demo modu (Supabase anahtarı gerektirmeden hemen çalıştırmak için):

```powershell
if (!(Test-Path .env.local)) {
  (Get-Content .env.example).Replace('DEMO_MODE=false','DEMO_MODE=true') | Set-Content .env.local
}
```

Canlı Supabase bağlantısıyla çalıştırmak için `.env.example` dosyasını `.env.local` olarak kopyalayıp aşağıdaki ortam değişkenlerini doldurun.

---

## 5. Ortam Değişkenleri (`.env.example`)
| Değişken | Ne İşe Yarar? | Nereden Alınır? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Uygulamanın tarayıcıdaki tam adresi (sonunda `/` olmadan, CSRF/origin doğrulaması için). | Yerelde `http://127.0.0.1:3000`, canlıda `https://vitrinkampus.vercel.app`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje API adresi. | Supabase Dashboard → Project Settings → API. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase istemci/genel (publishable / anon) API anahtarı. | Supabase Dashboard → Project Settings → API Keys. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yalnızca sunucuda çalışan yetkili Supabase secret/service_role anahtarı. | Supabase Dashboard → Project Settings → API Keys. |
| `IDENTITY_KEY` | Hassas kayıt şifreleme ve OTP oturum HMAC imzası için 32 baytlık (64 hex karakter) gizli anahtar. | `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` komutuyla üretilir. |
| `GROQ_API_KEY` | Yapay zeka ilan fotoğrafı analizi ve tutanak karşılaştırması için Groq API anahtarı (opsiyonel; boşsa manuel ilan çalışır). | https://console.groq.com/keys |
| `GROQ_VISION_MODEL` | Kullanılacak çok modlu görsel model adı (varsayılan: `qwen/qwen3.8-27b`). | Groq Vision model listesi. |
| `DEMO_MODE` | `true` ise yerelde PGlite ile demo modunda çalışır; canlıda mutlaka `false` olmalıdır. | Manuel (`true` / `false`). |
| `NEXT_PUBLIC_DATA_CONTROLLER` | KVKK aydınlatma metninde gösterilecek veri sorumlusu adı (opsiyonel). | Proje sahibi bilgisi. |
| `NEXT_PUBLIC_PRIVACY_CONTACT` | KVKK iletişim e-posta adresi (opsiyonel). | Proje iletişim e-postası. |

---

## 6. Veritabanı Kurulumu
- **Yerel Demo Modu (`DEMO_MODE=true`):** Ek kurulum gerekmez; uygulama açılışında bellek içi PGlite üzerinde `schema.sql`, `src/server/local.sql` ve `src/server/seed.sql` otomatik uygulanır.
- **Canlı Supabase Kurulumu (`DEMO_MODE=false`):**
  1. Yeni ve boş bir Supabase projesinde **SQL Editor** üzerinden kök dizindeki [`schema.sql`](schema.sql) dosyasını tek seferde çalıştırın (mevcut eski sürümlerden yükseltme için `migrations/002_market.sql` – `007_discovery.sql` dosyaları sırayla uygulanabilir).
  2. Örnek ürün ve satıcı verileri için `src/server/seed.sql` içindeki örnek kayıtları ekleyin.
  3. **Authentication → Providers → Email** bölümünde **Confirm email** açık, **Email OTP length = 6**, **OTP expiration = 600** sn olarak ayarlayın.
  4. **Authentication → Emails → Templates** altında **Confirm sign up** ve **Magic link or OTP** şablonlarına [`docs/kampus-kod.html`](docs/kampus-kod.html) içeriğini kaydedin ve **SMTP Settings** üzerinden SMTP (Gmail App Password veya Resend) bağlayın.
  5. **Authentication → URL Configuration → Site URL** alanına canlı site adresini girin.

---

## 7. Çalıştırma (Geliştirme Modu)
```powershell
npm run dev
```
Uygulama varsayılan olarak **http://127.0.0.1:3000** adresinde açılır.

---

## 8. Build / Derleme (Üretim)
```powershell
npm run build
npm start
```
Derleme Next.js `--webpack` modu ile alınır (`@electric-sql/pglite` ve `sharp` uyumluluğu için).

---

## 9. Deploy (Yayınlama)
Proje **GitHub** (`https://github.com/barissakca/vitrinkampus`, `main` dalı) üzerinden **Vercel**'e bağlıdır ve her `main` push işleminde otomatik derlenip yayınlanır:
1. Vercel'de `barissakca/vitrinkampus` reposu Next.js ön ayarıyla içe aktarılır.
2. Yukarıdaki tüm ortam değişkenleri (`DEMO_MODE=false` olacak şekilde) Vercel **Settings → Environment Variables** bölümüne eklenir.
3. Canlı adres: **https://vitrinkampus.vercel.app**

---

## 10. Test
```powershell
# TypeScript tip denetimi
npm run check

# Birim, SQL, OTP, i18n ve AI analiz testleri (32 test)
npm test

# (Opsiyonel) Yerel demo sunucusu açıkken Playwright tarayıcı testleri
npm run test:browser
```

---

## 11. Bilinen Sorunlar ve Kısıtlar
- **Ödeme Simülasyonu:** Gerçek banka/sanal POS entegrasyonu yoktur; sepet ve sipariş ödemeleri veritabanı düzeyinde atomik ödeme simülasyonu ile işlenir.
- **Bellek İçi Hız Sınırı (Rate Limit):** Sunucu içi hız sınırları (`src/server/core.ts`) süreç belleğinde tutulduğundan serverless/çoklu sunucu örnekleri arasında paylaşılmaz; ek olarak Supabase Auth SMTP/rate-limit koruması devrededir.
- **SMTP Teslimatı:** Sunum ortamında kişisel Gmail SMTP kullanıldığından yüksek hacimli üretim trafiğinde Resend/SendGrid gibi kurumsal bir işlem e-posta sağlayıcısına geçilmesi önerilir.
- **AI Analiz Sınırları:** Groq Vision yanıt kalitesi fotoğrafın ışığına/açısına ve ücretsiz API kota sınırlarına bağlıdır; bu nedenle tüm alanlar kullanıcı tarafından düzenlenebilir bırakılmıştır.

---

## 12. Ekip ve İş Bölümü
- **Barış Ali Akça** — Ön-Yüz Yazılım Geliştirme, arayüz/tema tasarımı, Supabase & Vercel canlı yayın, AI entegrasyonu ve testler.
- **Burak Göktuğ Oksun** — Ön-Yüz Yazılım Geliştirme, ürün akışları ve kullanıcı deneyimi testleri.
- **Ahmet Behiç Yağcı** — Ön-Yüz Yazılım Geliştirme, içerik, doğrulama senaryoları ve sunum hazırlığı.

---

## YZ Destekli Geliştirme Dosyaları
Proje kök dizininde YZ kural ve dokümantasyon dosyaları da yer alır: `AGENTS.md`, `ILAN-ASISTANI.md`, `TEMA-DIL.md`, `YENILIKLER.md`, `PERFORMANS.md`, `RAPOR.md`, `Vitrin-Kampus-Rakip-Raporu.md`.
