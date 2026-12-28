# Vitrin Kampüs

## 1. Proje Özeti

**Vitrin Kampüs**, yalnızca doğrulanmış `.edu.tr` üniversite e-posta adresine sahip öğrencilerin katılabildiği, kampüs içi ikinci el ürün satış ve günlük kiralama pazaryeridir.

- **Canlı Web Sitesi:** https://vitrinkampus.vercel.app
- **Ekip & Teknoloji Tanıtım Sayfası:** https://vitrinkampus.vercel.app/ekip
- **Kaynak Kod Deposu:** https://github.com/barissakca/vitrinkampus

### Temel Özellikler
- **Üniversite E-postası (`.edu.tr`) + 6 Haneli OTP Girişi:** Parolasız doğrulama, DNS MX kaydı denetimi ile sahte alan adlarının engellenmesi ve e-posta ön ekinden otomatik kullanıcı adı ataması.
- **Satış ve Günlük Kiralama:** Tek bir ilanda hem satış hem günlük kiralama seçeneği, tarih çakışma kontrolü, sepet/toplu ödeme simülasyonu ve kampüs içi serbest/hızlı teslimat noktası seçimi.
- **Yapay Zeka Destekli İlan Asistanı ve Tutanak Kıyaslama:** Groq Vision (`qwen/qwen3.8-27b`) ile ürün fotoğraflarından marka, model, renk, kondisyon, açıklama ve tahmini TL fiyat önerisi; kiralamalarda teslim ve iade fotoğraflarının yapay zeka ile karşılaştırılması.
- **Kampüs Keşif & Etkileşim:** Üniversite ve kategori filtreleme, kayıtlı aramalar, fiyat düşüşü takibi, `/araniyor` talep panosu, satıcı-alıcı mesajlaşması ve fiyat teklifi (pazarlık), 8 dil desteği, varsayılan koyu/açık tema ve yeni giriş yapan kullanıcılar için sağ altta interaktif Kampüs Rehberi maskotu.

---

## 2. Teknoloji Yığını

| Katman | Teknolojiler |
| --- | --- |
| **Ön Yüz & Çatı** | Next.js `16.5.1` (App Router, `--webpack`), React `19.2`, TypeScript `5.9`, Tailwind CSS `v4`, Lucide React, Manrope Variable |
| **Veritabanı & Depolama** | **Supabase** (PostgreSQL, Row Level Security / RLS, PL/pgSQL RPC fonksiyonları, özel Storage bucket'ları) · Yerel demo/test için **PGlite** |
| **Kimlik Doğrulama & E-posta** | Supabase Auth (6 haneli Email OTP) + HMAC-SHA256 oturum doğrulama (`vk-otp`) + Custom SMTP (Gmail App Password / Resend) |
| **Uygulama İçi Yapay Zeka** | **Groq API** (`groq-sdk`) — **`qwen/qwen3.8-27b`** Vision modeli |
| **Geliştirme Süreci AI Modelleri** | **Gemini Neon** ve **Astra 6.3** |
| **Doğrulama & Görsel İşleme** | Zod `v4`, Sharp `0.34`, Playwright Core, Node.js yerleşik test runner (`node:test`) |
| **Barındırma & Sürüm Kontrolü** | **Vercel** (Hobby / Ücretsiz) & **GitHub** |

---

## 3. Gereksinimler

- **Node.js:** `>= 22.18.0` (geliştirme ve doğrulama Node.js 24 ile yapıldı)
- **npm:** `>= 10`
- **Canlı mod için:** Ücretsiz bir **Supabase** projesi, **Groq API** anahtarı (isteğe bağlı, AI özellikleri için) ve **SMTP** bağlantısı (Gmail Uygulama Şifresi veya Resend)
- **Yerel demo modu için:** Ek veritabanı kurulumu gerekmez (PGlite bellek içinde çalışır)

---

## 4. Kurulum Adımları

```bash
# 1. Depoyu klonlayın veya zip dosyasını açıp proje klasörüne girin
cd vitrinkampus

# 2. Bağımlılıkları yükleyin
npm ci
# (veya npm install)

# 3. Örnek ortam dosyasını kopyalayın
cp .env.example .env.local
```

> **Windows PowerShell için hızlı demo kurulumu:**
> ```powershell
> npm.cmd ci
> (Get-Content .env.example).Replace('DEMO_MODE=false','DEMO_MODE=true') | Set-Content .env.local
> npm.cmd run dev
> ```

---

## 5. Ortam Değişkenleri (`.env.example`)

| Değişken | Zorunluluk | Açıklama ve Nereden Alınır? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canlıda zorunlu | Uygulamanın tam adresi (sonda `/` olmadan). Yerelde `http://127.0.0.1:3000`, canlıda `https://vitrinkampus.vercel.app`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Canlıda zorunlu | Supabase Dashboard → **Project Settings → API → Project URL**. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Canlıda zorunlu | Supabase Dashboard → **Project Settings → API Keys → Publishable key**. |
| `SUPABASE_SERVICE_ROLE_KEY` | Canlıda zorunlu | Supabase Dashboard → **Project Settings → API Keys → Secret (`service_role`) key**. Yalnızca sunucuda kalır, istemciye gönderilmez. |
| `IDENTITY_KEY` | Canlıda zorunlu | 32 rastgele baytın 64 hex karakterlik hali (OTP oturum imzalama ve şifreleme). Üretmek için: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` |
| `GROQ_API_KEY` | İsteğe bağlı | [console.groq.com](https://console.groq.com) üzerinden alınan API anahtarı. Boş bırakılırsa manuel ilan oluşturma normal çalışır, AI asistanı gizlenir. |
| `GROQ_VISION_MODEL` | İsteğe bağlı | Çoklu görsel girişli Groq modeli. Varsayılan: `qwen/qwen3.8-27b`. |
| `DEMO_MODE` | Geliştirme | `true` yapıldığında ve `NEXT_PUBLIC_SUPABASE_URL` boşken uygulama yerel PGlite veritabanı ve örnek verilerle çalışır. Canlıda mutlaka `false` olmalıdır. |
| `NEXT_PUBLIC_DATA_CONTROLLER` | İsteğe bağlı | KVKK metninde gösterilecek veri sorumlusu adı. |
| `NEXT_PUBLIC_PRIVACY_CONTACT` | İsteğe bağlı | KVKK gizlilik iletişim adresi. |

---

## 6. Veritabanı Kurulumu

### A) Yeni Supabase Projesi (Canlı Kurulum)
1. Supabase üzerinde boş bir proje oluşturun.
2. **SQL Editor** ekranında kök dizindeki [schema.sql](schema.sql) dosyasını tek seferde çalıştırın. Bu dosya tüm tabloları, `.edu.tr` trigger'ını (`sync_student`), RLS politikalarını, Storage bucket'larını (`student-docs`, `market-media`, `order-proof`) ve RPC fonksiyonlarını (`market`, `discovery`, `pay_basket`, `save_profile`, `inbox_status`) kurar.
3. Mevcut eski sürümlerden geçiş için `migrations/002_market.sql` – `migrations/007_discovery.sql` dosyaları sırayla uygulanabilir.
4. **Supabase Auth Ayarları:**
   - **Authentication → Providers → Email:** `Confirm email` açık, **Email OTP length = `6`**, **Email OTP expiration = `600`** saniye.
   - **Authentication → Emails → SMTP Settings:** Custom SMTP (örn. Gmail App Password veya Resend) yapılandırın.
   - **Authentication → Emails → Templates:** **Confirm sign up** ve **Magic link or OTP** şablonlarına [docs/kampus-kod.html](docs/kampus-kod.html) içeriğini kaydedin.
   - **Authentication → URL Configuration:** `Site URL` alanına uygulama adresinizi (`https://vitrinkampus.vercel.app`) yazın.
5. *(İsteğe bağlı)* Örnek katalog verileri için `src/server/seed.sql` içindeki örnek satıcı ve 8 örnek ilan referans alınabilir.

### B) Yerel Bellek İçi Demo (PGlite)
`.env.local` içinde `DEMO_MODE=true` ve `NEXT_PUBLIC_SUPABASE_URL=` (boş) olduğunda sunucu başlarken `schema.sql`, `src/server/local.sql` ve `src/server/seed.sql` dosyalarını otomatik olarak bellek içi PGlite veritabanına yükler.

---

## 7. Çalıştırma (Geliştirme Modu)

```bash
npm run dev
```

Uygulama varsayılan olarak **http://127.0.0.1:3000** adresinde açılır. Farklı bir portta çalıştırmak için:

```bash
npx next dev --webpack --hostname localhost --port 3131
```

---

## 8. Build / Derleme (Üretim)

```bash
npm run build
npm start
```

> Not: `@electric-sql/pglite` ve `sharp` uyumluluğu için `build` ve `dev` komutları Next.js 16 `--webpack` bayrağıyla yapılandırılmıştır.

---

## 9. Deploy (Vercel Canlı Yayın)

Proje **GitHub → Vercel** otomatik CI/CD hattıyla **https://vitrinkampus.vercel.app** adresinde yayınlanmaktadır:

1. Vercel panelinden `barissakca/vitrinkampus` GitHub deposunu **Import** edin (Framework: Next.js, Root Directory: `./`).
2. **Settings → Environment Variables** bölümüne `.env.example` tablosundaki üretim değişkenlerini (`DEMO_MODE=false`, `NEXT_PUBLIC_SITE_URL=https://vitrinkampus.vercel.app`, Supabase URL/anahtarları, `IDENTITY_KEY`, `GROQ_API_KEY`, `GROQ_VISION_MODEL=qwen/qwen3.8-27b`) ekleyin.
3. **Deploy** edin. `main` dalına yapılan her `git push` otomatik olarak yeni üretim sürümünü derleyip yayınlar.

---

## 10. Test ve Doğrulama

```bash
# TypeScript tip kontrolü
npm run check

# Birim ve PostgreSQL (PGlite) entegrasyon testleri (32 test)
npm test
```

- `npm run check` (`tsc --noEmit`): Tüm TypeScript dosyalarını sıfır hata ile doğrular.
- `npm test` (`node --test tests/*.test.mjs`): E-posta/MX kontrolü, OTP oturum güvenliği, toplu sepet ödemesi, mesaj gizliliği, AI inceleme kuralları, çoklu dil sözlüğü, ilan taslağı ve profil/vitrin yetkilerini kapsayan **32 otomatik testi** çalıştırır.
- Ek olarak yerel demo çalışırken Playwright tabanlı uçtan uca tarayıcı testleri (`npm run test:browser`, `npm run test:languages`, `npm run test:editor`) çalıştırılabilir.

---

## 11. YZ Destekli Geliştirme, Kural & Prompt Dosyaları

Projenin geliştirilmesinde **Gemini Neon** ve **Astra 6.3** modelleri birlikte kullanılmıştır. Depoda bulunan YZ kural, prompt ve teknik tasarım belgeleri:
- [AGENTS.md](AGENTS.md) — Next.js 16 ajan çalışma kuralları
- [ILAN-ASISTANI.md](ILAN-ASISTANI.md) — Görsel ilan asistanı tasarımı ve halüsinasyon azaltma ilkeleri
- [src/app/api/ai/route.ts](src/app/api/ai/route.ts) — Groq Vision (`qwen/qwen3.8-27b`) ilan analizi ve teslim/iade hasar tutanağı sistem promptları
- [TEMA-DIL.md](TEMA-DIL.md), [YENILIKLER.md](YENILIKLER.md), [PERFORMANS.md](PERFORMANS.md), [RAPOR.md](RAPOR.md) — Sürüm, performans ve mimari raporları

---

## 12. Bilinen Sorunlar ve Kısıtlar

- **Ödeme Simülasyonu:** Gerçek banka/sanal POS entegrasyonu yerine akademik proje kapsamında güvenli ödeme havuzu ve bakiye simülasyonu kullanılmaktadır; gerçek para çekilmez.
- **Bellek İçi Hız Sınırı (Rate Limit):** `src/server/core.ts` içindeki istek sınırlayıcı sunucu belleğinde (`globalThis`) tutulur; çoklu serverless instance arasında paylaşılmaz (kalıcı hız sınırları Supabase Auth katmanında da uygulanır).
- **SMTP Sağlayıcısı:** Sunum aşamasında ücretsiz Gmail Uygulama Şifresi SMTP kullanılmıştır; yüksek hacimli üretim kullanımında özel alan adı doğrulamalı kurumsal bir SMTP sağlayıcısına (örn. Resend) geçilmesi gerekir.
- **Groq Ücretsiz Katman Kotası:** Groq API ücretsiz geliştirici katmanında dakika/günlük hız limitleri bulunur; limit aşımında uygulama kullanıcıya dostça uyarı verip manuel ilan girişine izin verir.
- **Yerel Demo Kalıcılığı:** `DEMO_MODE=true` modunda PGlite ve yüklenen dosyalar bellekte tutulduğundan sunucu yeniden başladığında sıfırlanır.

---

## 13. Bütçe ve Kaynaklar

Projenin tamamı ücretsiz katmanlar kullanılarak **0 TL (\$0)** maliyetle canlıya alınmıştır:
- **Vercel (Hobby):** Ücretsiz
- **Supabase (Free Tier — PostgreSQL, Auth, Storage):** Ücretsiz
- **Groq Vision API (`qwen/qwen3.8-27b` Free Tier):** Ücretsiz
- **Gmail SMTP (Uygulama Şifresi):** Ücretsiz
- **GitHub:** Ücretsiz

---

## 14. Ekip ve İş Bölümü

| Ad Soyad | Bölüm / Görev | Sorumluluklar |
| --- | --- | --- |
| **Barış Ali AKÇA** | Ön-Yüz Yazılım Geliştirme | Vitrin arayüzü, ana sayfa hero slider, koyu/açık tema ve 8 dil desteği, ilan verme & AI asistan entegrasyonu, Supabase/Vercel canlı dağıtım |
| **Burak Göktuğ OKSUN** | Ön-Yüz Yazılım Geliştirme | Filtreleme & keşif arayüzleri, kampüste teslim noktası ve aranıyor panosu bileşenleri, kullanıcı deneyimi testleri ve hata ayıklama |
| **Ahmet Behiç YAĞCI** | Ön-Yüz Yazılım Geliştirme | Hesabım / satıcı vitrini, sepet ve sipariş/kiralama akışı arayüzleri, mesajlaşma ekranı, rehber maskot ve dokümantasyon |
