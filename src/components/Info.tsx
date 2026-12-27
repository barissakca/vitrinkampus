import { useState } from "react";
import questions from "@/i18n/faq.json";
import policies from "@/i18n/policies.json";
import { useLanguage } from "@/i18n/Preferences";
import {
  BookOpen,
  Camera,
  GraduationCap,
  Plus,
  UsersRound,
} from "lucide-react";
import { useCampus } from "./context";
const faq = [
  [
    "Vitrin Kampüs nedir?",
    "Üniversite öğrencilerinin birbirinden ikinci el ürün alabildiği ve ihtiyaç duyduğu eşyayı günlük kiralayabildiği bir ders projesi. Aynı ürün hem satılık hem kiralık olabilir.",
  ],
  [
    "İkinci el alışveriş güvenli mi?",
    "Öğrenci doğrulaması, profil yorumları ve kayıtlı teslim adımları riski azaltmaya yardımcı olur. Ürünü aydınlık, kalabalık bir yerde dene. Şifreni veya kart bilgilerini paylaşma. Bu sürüm gerçek ödeme almaz.",
  ],
  [
    "Hesabımı nasıl doğrularım?",
    "Üniversitenin .edu.tr adresiyle kaydol, e-postanı onayla ve Hesabım bölümünden öğrencilik başvurusu yap. Yerel sunumda yalnızca örnek hesaplar ve kurgusal belgeler kullan.",
  ],
  [
    "Nasıl satış yaparım?",
    "İlan ver düğmesinden fotoğrafları ekle. Ürünün durumunu, kusurlarını, markasını ve fiyatını gir. Sadece Satılık veya İkisi Birden seçip yayınla.",
  ],
  [
    "Fotoğraftan ilan oluşturabilir miyim?",
    "Groq bağlantısı açıksa otomatik doldurmayı seçip fotoğraf yükle. Tüm ürün fotoğrafları birlikte analiz edilir. Videolar gönderilmez. Markayı, modeli, açıklamayı, rengi ve önerilen fiyatları yayınlamadan önce değiştirebilirsin.",
  ],
  [
    "Günlük kiralama bedeli nasıl hesaplanıyor?",
    "İlk ve son gün dahildir. Örneğin pazartesiden çarşambaya üç günlük ücret ödersin. Tek günlük kiralama için aynı tarihi iki kez seç. Çizili günler doludur.",
  ],
  [
    "Teslim süreci nasıl işliyor?",
    "Ödeme ekranında kampüs içinden bir buluşma noktası seç. Saati mesajla netleştir. Satıcı teslimi kaydeder. Kiralamada satıcı teslimde, kiracı iadede fotoğraf yükler. Son adımda alıcı işlemi onaylar.",
  ],
  [
    "Ödememi nasıl yapıyorum?",
    "Kart veya kampüste teslim ve havale seçebilirsin. İki seçenek de simülasyondur. Gerçek para gönderme. Tutar, alıcının son onayıyla satıcının örnek cüzdanına geçer.",
  ],
  [
    "Satın aldığım ürün ilandan farklı ise ne olur?",
    "Son onayı verme. Hesabım → Siparişlerim üzerinden İtiraz aç seçeneğiyle farkı anlat. Yönetici incelemesi boyunca aktarım durur. Yönetici işlemi iptal edebilir veya devamına karar verebilir. Tamamlanmış işlemler için bu düğme açılmaz.",
  ],
  [
    "Satıcı olarak nasıl korunurum?",
    "Ürün durumunu ilanda açıkça yaz. Teslimi uygulamada kaydet. Kiralamada teslim ve iade fotoğraflarını aynı açıdan çek. Sorun varsa son onaydan önce siparişten itiraz aç.",
  ],
  [
    "Sepet ürünü bana ayırır mı?",
    "Hayır. Her ürünün buluşma ve tarih seçimi ayrı yapılır. Uygunluk ödeme anında tekrar kontrol edilir. Kalp simgesi ise daha sonra bakmak istediğin ilanı favorilere kaydeder.",
  ],
  [
    "Satıcıyı nasıl değerlendiririm?",
    "Üründeki satıcı adına dokun. Profilin altında bir yıldız puanı ve yorum bırakabilirsin. Bir satıcıya yazdığın değerlendirmeyi güncelleyebilirsin. Ürünle ilgili sorular ürün sayfasında kalır.",
  ],
  [
    "Analiz çerezlerini nasıl kapatırım?",
    "Sayfanın altından Çerez ayarları bağlantısına gir ve Çerezleri reddet seçeneğine dokun. Hesabını ve temel işlevleri kullanmaya devam edebilirsin.",
  ],
];
const terms = [
  [
    "Taraflar ve kapsam",
    "Bu koşullar, Vitrin Kampüs ders projesinin üyeleri ile platformu işleten taraf arasındaki kullanım ilişkisini düzenler. Öğrenciler kendi ürünlerini sunar. İlan sahibi ile ürünün alıcısı veya kiracısı, fiyat ve teslim koşullarını birbirleriyle kararlaştırır. Platform bu eşyaların sahibi değildir.",
  ],
  [
    "Hesap ve üyelik",
    "Pazara tam erişim için kişisel üniversite e-postası, e-posta onayı ve öğrenci doğrulaması gerekir. Hesabını başkasına kullandırma. Bilgilerini doğru ve güncel tut. E-posta değiştiğinde yeniden doğrulama istenir. Demo hesapları kurgusaldır ve gerçek işlem için kullanılamaz.",
  ],
  [
    "İlan verenin sorumlulukları",
    "Yalnızca üzerinde tasarruf hakkın bulunan, kampüste teslim edilebilecek ürünler ekle. Fotoğraf, marka, model, beden, aksesuar, çalışmayan işlev ve onarım bilgilerini doğru ver. Satış fiyatı ile günlük kiralama ücretini ayrı belirt. Depozito notu otomatik tahsilat oluşturmaz.",
  ],
  [
    "Yasak içerikler",
    "Çalıntı, sahte, hukuka aykırı veya kampüs kurallarına aykırı ürünler, başkalarının kimlik belgeleri, giriş bilgileri ve izinsiz kopyalanmış materyaller yayınlanamaz. Yanıltıcı fiyat, sahte değerlendirme, toplu reklam, taciz ve ayrımcılık yasaktır.",
  ],
  [
    "Teklifler ve sepet",
    "İlana verilen teklif yalnızca belirtilen işlem türü içindir. Satıcı kabul veya ret verebilir. Kabul edilmiş teklif ilgili alıcı tarafından bir kez kullanılabilir. Favori, sepet ve ödeme bekleyen sipariş ürün üzerinde öncelik sağlamaz.",
  ],
  [
    "Ödeme simülasyonu",
    "Kart ve havale adımları eğitim amaçlıdır. Gerçek ödeme, banka transferi, fon saklama, ödeme garantisi veya nakit çekme hizmeti sunulmaz. Cüzdan örnek bir muhasebe kaydıdır. Başka bir kullanıcının paylaştığı bağlantıya ödeme yapma.",
  ],
  [
    "Kiralama süresi ve iade",
    "Kiralama başlangıç ve bitiş günlerini içerir. Günlük ücret gün sayısıyla çarpılır. Tarihler İstanbul saatine göre değerlendirilir. Kiracı eşyayı özenle kullanır ve kararlaştırılan yerde aksesuarlarıyla iade eder. Teslim ve iade anındaki durumu taraflar fotoğrafla kayıt altına alır.",
  ],
  [
    "Teslim ve son onay",
    "Kampüste ortak alan seç. Buluşma saatini yazılı olarak doğrula. Teslim alan kişi ürünü inceler ve ilanla karşılaştırır. Teslim veya kiralama iadesi tamamlandığında alıcının son onayı örnek bakiyeyi satıcıya aktarır.",
  ],
  [
    "İptal, ayıp ve itiraz",
    "Ödeme bekleyen siparişi alıcı iptal edebilir. Ödeme simülasyonundan son onaya kadar taraflardan biri sipariş başına bir itiraz açabilir. İnceleme süresince işlem durur. Taraf olmayan yönetici gerekçeyle iptal veya devam kararı kaydeder. İptalde satıcıya bakiye aktarılmaz. Bu mekanizma gerçek bir iade garantisi sunmaz. Uygulanabilen kanuni başvuru hakları saklıdır.",
  ],
  [
    "Yorumlar, puanlar ve iletişim",
    "Sorular ve satıcı yanıtları ürün sayfasında, bağımsız değerlendirmeler satıcı profilinde gösterilir. Profil yıldızları ve işlem güven puanı ayrıdır. Bir kullanıcı kendini değerlendiremez. Yorumlara açık adres, telefon veya kimlik bilgisi yazma. Özel mesajlar yalnızca ilgili görüşmenin taraflarına gösterilir.",
  ],
  [
    "Görseller ve yapay zekâ",
    "Yayınladığın içeriğin hakları sana aittir. Platforma içeriğini hizmetin sunulması için saklama, boyutlandırma ve ilgili üyelere gösterme izni verirsin. Yalnızca paylaşmaya yetkili olduğun görselleri kullan. İsteğe bağlı görsel analiz tahmindir. Fiyat, nitelik veya hasar hakkında kesin karar oluşturmaz. Yayından önce doğruluğu sen kontrol edersin.",
  ],
  [
    "Denetim ve hesap kısıtlamaları",
    "Yönetici kurallara aykırı ilanı gizleyebilir, uygunsuz yorumu kaldırabilir veya hesabı askıya alabilir. Hesap ve ilan müdahalelerinde gerekçe kaydedilir. Açık teslim işlemleri sonuçlandırılmadan hesap askıya alınmaz. İlanın yayından kalkması işlem kayıtlarını kendiliğinden silmez.",
  ],
  [
    "Hizmetin sona ermesi ve uyuşmazlıklar",
    "Bakım ve geliştirme sırasında erişim kesilebilir. Demo yeniden başlatıldığında örnek kayıtlar silinir. Hesap kapatma ve kişisel veri talepleri için aydınlatma metnindeki başvuru kanalları esas alınır. Hizmet koşulları değişirse güncel metin ve sürüm tarihi bu sayfada yayımlanır. Emredici mevzuattan doğan haklar ve yetkili mercilere başvuru yolları saklıdır.",
  ],
];
const privacy = [
  [
    "Kapsam ve toplama yöntemi",
    "Bu metin ziyaretçilerin, üyelerin, alıcıların ve ilan verenlerin bilgilerini kapsar. Bilgiler kayıt ve profil formları, kamera veya galeri, mesajlar, sipariş adımları ve tarayıcı tercihleriyle elektronik ortamda toplanır. Öğrenci belgesini yönetici inceler.",
  ],
  [
    "Üyelik ve doğrulama",
    "Üniversite e-postası, alan adı, kullanıcı kimliği ve doğrulama durumu erişimi yönetmek için kullanılır. Ad soyad, öğrenci numarası, bölüm, telefon, T.C. kimlik numarası ve öğrenci belgesi başvuru sırasında alınır. Numaranın kontrol basamakları denetlenir ve tekrar kaydı önlemek için anahtarlı özet kullanılır. Bu, nüfus kayıt sorgusu değildir. Gereksiz bilgiler ve özel nitelikli veriler görsellerden çıkarılmalıdır.",
  ],
  [
    "Profil ve görünürlük",
    "Kullanıcı adı, profil fotoğrafı, kısa biyografi, ad ve soyadın ilk harfi, üniversite alan adı, güven puanı ve ilanlar doğrulanmış üyeler tarafından görülebilir. Yorumlar, yıldızlar ve satıcı yanıtları ilgili sayfalarda yer alır. Profil yorumunda tamamlanmış alışveriş bilgisi bir etiketle gösterilebilir.",
  ],
  [
    "İşlem bilgileri",
    "Favoriler, sepet, ürün görselleri, teklifler, mesajlar, buluşma noktası, tarih, tutar, itiraz metni, teslim ve iade görselleri ile işlem puanları alışverişi yürütmek ve anlaşmazlıkları incelemek için işlenir. Kart numarası, CVV ve banka parolası istenmez.",
  ],
  [
    "Amaçlar ve hukuki sebepler",
    "Üyelik, ilan, mesaj ve sipariş işlemlerinde sözleşmenin kurulması veya ifası için gereklilik (KVKK m.5/2-c), uyuşmazlık kayıtlarında hakkın tesisi, kullanılması veya korunması (m.5/2-e), ölçülü güvenlik ve sahte hesap kontrollerinde hakları zedelemeyen meşru menfaat (m.5/2-f) değerlendirilir. Kanuni yükümlülük varsa m.5/2-ç kapsamında gerekli kayıtlar işlenir. İsteğe bağlı kitle ölçümü açık rızaya (m.5/1) dayanır. Aydınlatma, açık rızadan ayrıdır.",
  ],
  [
    "Kimlik bilgilerinin ölçülülüğü",
    "Bu eğitim sürümünde gerçek kimlik belgesi kullanmayın. T.C. kimlik numarası, öğrenci belgesi ve telefonun her biri için amaç, hukuki dayanak, daha az veriyle doğrulama imkânı ve saklama süresi canlı uygulama öncesinde ayrıca belirlenmelidir.",
  ],
  [
    "Alıcılar ve erişim",
    "Canlı yapılandırmada Supabase kimlik doğrulama, veritabanı ve özel dosya alanlarını sağlar. Mesajlar ve siparişler ilgili taraflara gösterilir. Yetkili yöneticiler üyelik ve ilan yönetimi için profil ile e-posta bilgilerine, başvuruyu incelemek için bekleyen kimlik ve belgeye, uyuşmazlıkta itiraz gerekçesine erişebilir. Yetkili kamu kurumlarına yalnızca hukuki zorunluluk kapsamında gerekli bilgi sağlanır.",
  ],
  [
    "Görsel analiz ve yurt dışı",
    "Otomatik doldurmayı seçtiğinde veya öneri istediğinde ilandaki tüm fotoğraflar (videolar hariç), hasar analizi istediğinde iki tutanak fotoğrafı Groq’a gönderilir. Öğrenci belgeleri bu işleme dahil edilmez. Görsellerde yüz ve kişisel belge bulundurma. Sunucu bölgesi ve hizmet sağlayıcıya bağlı yurt dışı aktarımlar için KVKK m.9 kapsamındaki uygun aktarım şartları ve güvenceler canlı kullanım öncesi belgelenmelidir.",
  ],
  [
    "Çerezler ve kitle ölçümü",
    "İzin verirsen sayfa türü, gün, ekran genişliğinden türetilen cihaz sınıfı ve rastgele tarayıcı kodunun özetiyle istatistik üretilir. Hesap kimliği, URL içindeki ürün numarası ve arama metni bu kayda eklenmez. Çerez ayarlarından izni geri alabilirsin. Reddetmek üyeliği etkilemez.",
  ],
  [
    "Saklama ve güvenlik",
    "Yerel örnekler sunucu belleğiyle sınırlıdır. Başvuru alanları uygulama katmanında şifrelenir. Belgeler özel alanda tutulur ve inceleme bitince yönetici ekranından erişim kapanır. Bu, dosyanın silindiği anlamına gelmez. Kitle ölçümü son 30 günü gösterir. Eski kayıtlar izleyen ölçüm veya vazgeçme işleminde temizlenir. Canlı saklama ve imha takvimi veri türü ve hukuki gerekliliklere göre kesinleştirilmelidir.",
  ],
  [
    "Hakların ve başvuru",
    "KVKK m.11 kapsamında verinin işlenip işlenmediğini ve amacına uygun kullanımını öğrenebilir, bilgi ve aktarılan alıcıları sorabilirsin. Eksik veya yanlış bilgilerin düzeltilmesini, koşulları varsa silme veya yok etme işlemini ve işlemin alıcılara bildirilmesini isteyebilirsin. Yalnızca otomatik incelemeyle aleyhine doğan sonuca itiraz edebilir, hukuka aykırı işlemenin yol açtığı zararın giderilmesini talep edebilirsin.",
  ],
  [
    "Başvuru usulü",
    "Talebini açıklayan başvuruyu veri sorumlusuna yazılı olarak veya mevzuatta tanımlı elektronik yollarla iletebilirsin. Kimlik ve iletişim bilgilerini yalnızca doğrulanmış başvuru kanalında paylaş. Başvurular talebin niteliğine göre en geç 30 gün içinde yanıtlanır. Kanuni koşullar oluşursa Kişisel Verileri Koruma Kuruluna şikâyet hakkın vardır.",
  ],
];
const cookies = [
  [
    "Zorunlu çerezler",
    "Oturum çerezleri hesabınla giriş yapmanı ve yetki kontrolünü sağlar. Yerel örnek oturum vk-demo ile, Supabase oturumu sağlayıcının kimlik doğrulama çerezleriyle yönetilir. Çıkış yaparak oturumunu kapatabilirsin.",
  ],
  [
    "Tercih kaydı",
    "vk-choice, kabul veya ret seçimini 180 gün hatırlar. İlk ziyarette seçim yapana kadar isteğe bağlı ölçüm kapalıdır. Tarayıcıdan çerezleri silersen tercih yeniden sorulur.",
  ],
  [
    "Görünüm ve dil",
    "Tema veya dil seçtiğinde vk-theme ve vk-language çerezleri ilgili tercihini bu tarayıcıda bir yıl saklar. Bu ayarlar istatistik izninden bağımsızdır. Üst menüden değiştirebilir veya tarayıcından silebilirsin.",
  ],
  [
    "İsteğe bağlı istatistik",
    "vk-audience, yalnızca kabul sonrası oluşturulan ve 30 gün tutulan rastgele bir tarayıcı kodudur. Kodun özetiyle ziyaret edilen sayfa türü, gün ve mobil veya masaüstü sınıfı sayılır. Yönetici toplamları görür. Reklam çerezi veya üçüncü taraf takip pikseli kullanılmaz.",
  ],
  [
    "Geri alma",
    "Alt bilgideki Çerez ayarları bağlantısından tercihini değiştirebilirsin. Ret sonrası ölçüm durur, istatistik çerezi kaldırılır ve mevcut tarayıcı koduna bağlı kayıtların silinmesi istenir. Aynı kişinin farklı tarayıcıları birbirine bağlanmaz.",
  ],
];
const controller = process.env.NEXT_PUBLIC_DATA_CONTROLLER,
  contact = process.env.NEXT_PUBLIC_PRIVACY_CONTACT;
export function Info({ page }: { page: string }) {
  const { t: tr, locale, lang } = useLanguage();

  const { state } = useCampus(),
    [q, setQ] = useState("");
  if (page === "Hakkımızda")
    return (
      <article className="story">
        <div className="storyHead">
          <GraduationCap size={44} />
          <h1>{tr("Üç öğrenciden bütün kampüse")}</h1>
          <p>
            {tr(
              "Bir ders projesi için bir araya geldik. Başlangıç noktamız, her dönem yeniden karşılaştığımız küçük bir sorundu.",
            )}
          </p>
        </div>
        <div className="paper">
          <h2>{tr("Bir sınav için hesap makinesi almak gerekir mi?")}</h2>
          <p>
            {tr(
              "Sınav haftasında bilimsel hesap makinesi arayan bir arkadaşımızı düşün. Aynı binada, geçen yıl o dersi bitirmiş bir öğrencinin çekmecesinde tam da aradığı model duruyor. İkisinin birbirinden haberi yok.",
            )}
          </p>
          <p>
            {tr(
              "Vitrin Kampüs’ü bu iki öğrenciyi buluşturmak için tasarladık. Bir dönemlik kitabı satın alabilir, bir günlük çekim için kamerayı kiralayabilir veya kullanmadığın bisikleti kendi kampüsünde satışa çıkarabilirsin.",
            )}
          </p>
          <div className="storyIcons">
            <BookOpen />
            {tr("Ders kitapları")}
            <Camera />
            {tr("Ekipman")}
            <UsersRound />
            {tr("Kampüste teslim")}
          </div>
          <h2>{tr("Öğrencinin bütçesini ve zamanını düşündük")}</h2>
          <p>
            {tr(
              "Satın alma ile kiralama ücretini aynı ilanda karşılaştırabilmeni, ürünün durumunu önceden sorabilmeni ve ders çıkışında ortak bir noktada buluşabilmeni istedik. Bizim için iyi bir sonuç, bir öğrencinin hesap makinesine zamanında ulaşması ve o makinenin çekmecede beklememesi.",
            )}
          </p>
          <a className="btn dark" href="/ekip">
            {tr("Ekibimizle tanış")}
          </a>
        </div>
      </article>
    );
  if (page === "SSS") {
    const rows = (lang === "tr" ? faq : questions[lang]).filter((row) =>
      row
        .join(" ")
        .toLocaleLowerCase(locale)
        .includes(q.trim().toLocaleLowerCase(locale)),
    );
    return (
      <article className="reading paper stack">
        <h1>{tr("Sıkça sorulan sorular")}</h1>
        <input
          type="search"
          placeholder={tr("Sorularda ara…")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {rows.map(([title, body]) => (
          <details key={title}>
            <summary>
              {title}
              <Plus size={18} />
            </summary>
            <p>{body}</p>
          </details>
        ))}
        {!rows.length && <p>{tr("Bu aramayla eşleşen soru yok.")}</p>}
      </article>
    );
  }
  const rows =
    page === "KVKK" ? privacy : page === "Çerezler" ? cookies : terms;
  const summary =
    lang === "tr"
      ? null
      : policies[lang][
          page === "KVKK"
            ? "privacy"
            : page === "Çerezler"
              ? "cookies"
              : "terms"
        ];
  const sections = (content: string[][]) =>
    content.map(([title, body], i) => (
      <section key={title}>
        <h2>
          {i + 1}. {title}
        </h2>
        <p>{body}</p>
      </section>
    ));
  return (
    <article className="reading paper">
      <h1>
        {page === "KVKK"
          ? tr("KVKK aydınlatma metni")
          : page === "Çerezler"
            ? tr("Çerez politikası")
            : tr("Kullanıcı sözleşmesi")}
      </h1>
      <small>{tr("13 Aralık 2026 · Sürüm 2")}</small>
      {page !== "Çerezler" &&
        (state.demo || !controller || !contact ? (
          <p className="warning">
            {tr(
              "Ders projesi için hazırlanan taslak. İşletmeci, veri sorumlusu ve resmî başvuru adresi henüz tanımlanmadı. Gerçek kişisel bilgi veya belge girmeyin.",
            )}
          </p>
        ) : (
          <p>
            {tr("İşletmeci ve veri sorumlusu ·")} {controller}
            <br />
            {tr("Başvuru ve iletişim ·")} {contact}
          </p>
        ))}
      {summary ? (
        <>
          <h2>{tr("Özet")}</h2>
          {sections(summary)}
          <details className="summaryOriginal">
            <summary>
              {tr("Türkçe tam metin")}
              <Plus size={18} />
            </summary>
            <div lang="tr">{sections(rows)}</div>
          </details>
        </>
      ) : (
        sections(rows)
      )}
      <p>
        <a href="/kvkk">KVKK</a> · <a href="/cerezler">{tr("Çerezler")}</a> ·{" "}
        <a href="/kullanici-sozlesmesi">{tr("Sözleşme")}</a>
      </p>
    </article>
  );
}
