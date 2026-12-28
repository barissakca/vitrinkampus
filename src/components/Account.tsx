"use client";
import { useState, useEffect } from "react";
import { useLanguage } from "@/i18n/Preferences";
import {
  BadgeCheck,
  ArrowUpRight,
  ArrowLeft,
  Pencil,
  Camera,
  Plus,
  Heart,
  MessageCircle,
  ChevronRight,
  ShieldCheck,
  Wallet,
  Star,
  GraduationCap,
  LogOut,
  UsersRound,
  Code2,
  PenTool,
  Server,
} from "lucide-react";
import { useCampus, request, values, command } from "./context";
import { fileUrl, edu, type Application } from "@/lib/common";
import { Avatar, ProfileEditor } from "./Shop";
import { Media } from "./Media";
import { Orders } from "./Transactions";
export function Login() {
  const { t: tr } = useLanguage();

  const { state, run, refresh, close, notify, busy } = useCampus(),
    [signup, setSignup] = useState(false),
    [email, setEmail] = useState(""),
    [waiting, setWaiting] = useState(false),
    [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);
  function login(data: object) {
    run(async () => {
      const result = await request("auth", data);
      if (result.sent) {
        setWaiting(true);
        setCooldown(60);
        return;
      }
      await refresh();
      close();
      notify(tr("Hoş geldin! Hesabını Hesabım bölümünden yönetebilirsin."));
    });
  }
  if (waiting)
    return (
      <form
        className="stack otpForm"
        onSubmit={(e) => {
          e.preventDefault();
          login({
            action: "confirm",
            email,
            code: values(e.currentTarget).code,
          });
        }}
      >
        <h2>{tr("E-postanı doğrula")}</h2>
        <b>{email}</b>
        <p>
          {tr(
            "E-postana gelen 6 haneli kodu gir. Kayıtlı değilsen önce hesap oluştur.",
          )}
        </p>
        <label>
          {tr("Doğrulama kodu")}
          <input
            autoFocus
            name="code"
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            placeholder="000000"
          />
        </label>
        <button className="btn orange" disabled={busy}>
          {tr("Doğrula")}
        </button>
        <button
          type="button"
          disabled={busy || cooldown > 0}
          onClick={() =>
            login({
              action: signup ? "signup" : "login",
              email,
              terms: signup ? "on" : undefined,
            })
          }
        >
          {tr("Kodu tekrar gönder")} {cooldown > 0 && "(" + cooldown + ")"}
        </button>
        <button type="button" onClick={() => setWaiting(false)}>
          {tr("E-postayı değiştir")}
        </button>
      </form>
    );
  return state.demo ? (
    <div className="stack">
      <h2>{tr("Demo hesabı seç")}</h2>
      <p>
        {tr(
          "Kurgusal öğrencilerle yerel sunum. Gerçek bilgi veya belge kullanma.",
        )}
      </p>
      {[
        tr("Deniz K. · Yönetici ve satıcı"),
        tr("Ege A. · Bisiklet sahibi"),
        tr("Ada Y. · Kamera sahibi"),
        tr("Cem U. · Kitap sahibi"),
        tr("Yeni öğrenci · Doğrulama bekliyor"),
      ].map((name, i) => (
        <button
          key={name}
          className="outline"
          onClick={() => login({ action: "demo", slot: i + 1 })}
        >
          <GraduationCap size={19} />
          {name}
        </button>
      ))}
    </div>
  ) : (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const d = values(e.currentTarget);
        if (!edu(d.email.trim()))
          return notify(tr("Yalnızca .edu.tr adresi kullanabilirsin."));
        setEmail(d.email.trim().toLowerCase());
        login({ ...d, action: signup ? "signup" : "login" });
      }}
    >
      <h2>{signup ? tr("Hesap oluştur") : tr("Giriş yap")}</h2>
      <p>{tr("Vitrin Kampüs üniversite öğrencilerine özel.")}</p>
      <label>
        {tr("Üniversite e-postası")}
        <input
          name="email"
          defaultValue={email}
          type="email"
          required
          placeholder="ad@ogr.itu.edu.tr"
          autoComplete="email"
        />
      </label>
      {signup && (
        <label className="consent">
          <input type="checkbox" name="terms" required />
          <span>
            <a href="/kullanici-sozlesmesi" target="_blank">
              {tr("Kullanıcı sözleşmesini")}
            </a>{" "}
            {tr("kabul ediyorum.")}{" "}
            <a href="/kvkk" target="_blank">
              {tr("KVKK aydınlatma metni")}
            </a>
          </span>
        </label>
      )}
      <button className="btn orange" disabled={busy}>
        {tr("Doğrulama kodu gönder")}
      </button>
      <button type="button" onClick={() => setSignup(!signup)}>
        {signup
          ? tr("Hesabın var mı? Giriş yap")
          : tr("Yeni misin? Hesap oluştur")}
      </button>
    </form>
  );
}
export function Account() {
  const { state, open } = useCampus(),
    { t: tr } = useLanguage();
  if (!state.me)
    return (
      <div className="empty">
        <h1>{tr("Hesabım")}</h1>
        <button className="btn orange" onClick={() => open("login")}>
          {tr("Giriş yap")}
        </button>
      </div>
    );
  return <Showcase key={state.me.id} />;
}
function Showcase() {
  const { state, run, open, busy } = useCampus(),
    { t: tr, date, money } = useLanguage();
  const me = state.me!;
  const [tab, setTab] = useState(() =>
    new URLSearchParams(window.location.search).has("siparisler")
      ? "orders"
      : "list",
  );
  const mine = state.items.filter((x) => x.owner === me.id && !x.deleted);
  const saved = state.items.filter(
    (x) => x.active && state.favorites.includes(x.id),
  );
  const active = state.orders.filter(
    (o) =>
      o.kind === "rent" &&
      ["Havuzda_Guvenli", "Teslim_Edildi"].includes(o.status),
  );
  const verified = me.status === "verified" && !me.suspended;
  const tabs = [
    ["list", tr("İlanlarım"), mine.length],
    ["orders", tr("Siparişlerim"), state.orders.length],
    ["saved", tr("Favorilerim"), saved.length],
  ] as const;
  const [category, setCategory] = useState("");
  const options = Array.from(new Set(mine.map((x) => x.category)));
  const currentCategory = options.includes(category) ? category : "";
  const products =
    tab === "saved"
      ? saved
      : mine.filter((x) => !currentCategory || x.category === currentCategory);
  const name = me.first_name
    ? me.first_name + " " + me.last_name
    : me.display_name === "Öğrenci"
      ? tr("Öğrenci")
      : me.display_name;
  return (
    <div className="myShop">
      <div
        className={"myBanner" + (me.banner ? " hasCover" : "")}
        style={
          me.banner
            ? {
                backgroundImage:
                  "linear-gradient(90deg,#111d,#1116),url(" +
                  fileUrl(me.banner) +
                  ")",
              }
            : undefined
        }
      >
        {verified && (
          <button
            className="changeCover"
            aria-label={tr("Kapak fotoğrafı")}
            title={tr("Kapak fotoğrafı")}
            onClick={() => {
              setTab("edit");
              requestAnimationFrame(() =>
                document
                  .getElementById("coverEdit")
                  ?.scrollIntoView({ block: "center" }),
              );
            }}
          >
            <Camera size={18} />
          </button>
        )}
        <div className="myPortrait">
          <Avatar name={name} path={me.avatar} />
          {verified && (
            <button
              aria-label={tr("Profil fotoğrafı")}
              onClick={() => setTab("edit")}
            >
              <Camera size={17} />
            </button>
          )}
        </div>
        <div className="myIntro">
          <p>{tr("Vitrinim")}</p>
          <h1>
            {name}
            {verified && <BadgeCheck aria-label={tr("Doğrulandı")} size={24} />}
          </h1>
          <div className="myMeta">
            {me.nickname && <strong>@{me.nickname}</strong>}
            <span>
              <GraduationCap size={17} />
              {me.university_domain}
            </span>
          </div>
          {me.bio && <div className="myBio">{me.bio}</div>}
          {verified && (
            <div className="myActions">
              <button
                className="btn dark"
                onClick={() => setTab(tab === "edit" ? "list" : "edit")}
              >
                {tab === "edit" ? (
                  <>
                    <ArrowLeft size={16} />
                    {tr("Vitrinim")}
                  </>
                ) : (
                  <>
                    <Pencil size={16} />
                    {tr("Profilimi düzenle")}
                  </>
                )}
              </button>
              <a href={"/satici/" + me.id}>
                {tr("Satıcı profilimi gör")}
                <ArrowUpRight size={16} />
              </a>
            </div>
          )}
        </div>
      </div>
      <div className="myLayout">
        <section className="myContent">
          {me.suspended ? (
            <p className="warning">{tr("Hesabın askıya alındı.")}</p>
          ) : tab === "edit" ? (
            <>
              <ProfileEditor done={() => setTab("list")} />
              <BannerEditor />
            </>
          ) : (
            <>
              <div className="myTabs">
                {tabs.map(([key, title, count]) => (
                  <button
                    key={key}
                    aria-pressed={tab === key}
                    onClick={() => setTab(key)}
                  >
                    {title}
                    <span>{count}</span>
                  </button>
                ))}
              </div>
              {tab === "orders" ? (
                <div className="stack myOrders">
                  {!!active.length && (
                    <>
                      <h3>
                        {tr("Aktif kiralamalar (")}
                        {active.length})
                      </h3>
                      {active.map((o) => (
                        <p key={o.id}>
                          {state.items.find((x) => x.id === o.listing)?.title} ·{" "}
                          {date(o.starts)} – {date(o.ends)}
                        </p>
                      ))}
                    </>
                  )}
                  <Orders />
                </div>
              ) : (
                <div className="myGrid">
                  {tab === "list" && options.length > 1 && (
                    <div className="myCategories">
                      {["", ...options].map((c) => (
                        <button
                          key={c}
                          aria-pressed={currentCategory === c}
                          onClick={() => setCategory(c)}
                        >
                          {c ? tr(c) : tr("Tümü")}
                        </button>
                      ))}
                    </div>
                  )}
                  {products.map((item) => (
                    <article key={item.id} className="myProduct">
                      <a href={item.active ? "/urun/" + item.id : undefined}>
                        {tab === "list" && (
                          <span
                            className={
                              "listingState" + (item.active ? " live" : "")
                            }
                          >
                            {item.sold
                              ? tr("Satıldı")
                              : item.hidden
                                ? tr("Gizlendi")
                                : item.active
                                  ? tr("Yayında")
                                  : tr("Yayında değil")}
                          </span>
                        )}
                        <img src={fileUrl(item.media[0])} alt="" />
                        <div>
                          <small>
                            {[
                              item.sale && tr("Satılık"),
                              item.rent && tr("Kiralık"),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </small>
                          <h2>{item.title}</h2>
                          <b>
                            {[
                              item.sale && money(item.sale),
                              item.rent && money(item.rent) + " " + tr("/ gün"),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </b>
                        </div>
                      </a>
                      {tab === "list" && <Manage item={item} />}
                    </article>
                  ))}
                  {tab === "list" ? (
                    <a className="myAdd" href="/ilan-ver">
                      <Plus size={30} />
                      {tr("İlan ver")}
                    </a>
                  ) : (
                    !saved.length && (
                      <a className="myAdd" href="/">
                        <Heart size={26} />
                        {tr("Vitrine dön")}
                      </a>
                    )
                  )}
                </div>
              )}
            </>
          )}
        </section>
        <aside className="mySide">
          {verified && (
            <>
              <div>
                <Star size={19} />
                {tr("Güven puanı")}
                <b>{me.trust}/100</b>
              </div>
              <div>
                <Wallet size={19} />
                {tr("Cüzdan · Demo")}
                <b>{money(me.balance)}</b>
              </div>
              <a href="/mesajlar">
                <MessageCircle size={19} />
                {tr("Mesajlar ve teklifler")}
                <ChevronRight size={16} />
              </a>
            </>
          )}
          {me.admin && (
            <button onClick={() => open("admin")}>
              <ShieldCheck size={19} />
              {tr("Yönetici paneli")}
            </button>
          )}
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await request("auth", { action: "logout" });
                location.replace("/");
              })
            }
          >
            <LogOut size={18} />
            {tr("Çıkış yap")}
          </button>
        </aside>
      </div>
    </div>
  );
}
function BannerEditor() {
  const { state, refresh, run, notify, busy } = useCampus(),
    { t: tr } = useLanguage();
  const banner = state.me?.banner;
  async function save(path: string) {
    await command("banner", { banner: path });
    await refresh();
    notify(tr("Profil kaydedildi."));
  }
  return (
    <section id="coverEdit" className="myEditor stack coverEditor">
      <h2>{tr("Kapak fotoğrafı")}</h2>
      <img
        alt={tr("Kapak fotoğrafı")}
        src={banner ? fileUrl(banner) : "/campus.webp"}
      />
      <Media bucket="market-media" onUpload={([p]) => save(p)} />
      {banner && (
        <button
          disabled={busy}
          className="outline"
          onClick={() => run(() => save(""))}
        >
          {tr("Fotoğrafı kaldır")}
        </button>
      )}
    </section>
  );
}
function Manage({ item }: { item: import("@/lib/common").Listing }) {
  const { state, run, refresh, busy } = useCampus(),
    { t: tr } = useLanguage();
  const finalSale = state.orders.some(
    (o) =>
      o.listing === item.id && o.kind === "sale" && o.status === "Tamamlandi",
  );
  function act(action: string) {
    if (action === "deleteListing" && !confirm(tr("İlan silinsin mi?"))) return;
    if (action === "markSold" && !confirm(tr("Satıldı olarak işaretle") + "?"))
      return;
    run(async () => {
      await command(action, { listing: item.id });
      await refresh();
    });
  }
  return (
    <details className="manageListing">
      <summary>{tr("İlanı yönet")}</summary>
      {!item.hidden && !finalSale && (
        <>
          {!item.sold && (
            <a href={"/ilan-ver?duzenle=" + item.id}>{tr("İlanı düzenle")}</a>
          )}
          <button
            disabled={busy}
            onClick={() => act(item.active ? "archive" : "relist")}
          >
            {item.active ? tr("Yayından kaldır") : tr("Yeniden yayınla")}
          </button>
          {!item.sold && (
            <button disabled={busy} onClick={() => act("markSold")}>
              {tr("Satıldı olarak işaretle")}
            </button>
          )}
        </>
      )}
      <button
        className="deleteListing"
        disabled={busy}
        onClick={() => act("deleteListing")}
      >
        {tr("İlanı sil")}
      </button>
    </details>
  );
}
export function Approvals() {
  const { t: tr, errorText } = useLanguage();

  const { run, notify } = useCampus(),
    [rows, setRows] = useState<Application[]>([]);
  async function load() {
    setRows(await command("queue"));
  }
  useEffect(() => {
    load().catch((e) => notify(errorText(e.message)));
  }, []);
  return (
    <div className="stack">
      <h2>{tr("Başvurular")}</h2>
      {!rows.length && <p>{tr("Bekleyen başvuru yok.")}</p>}
      {rows.map((r) => (
        <div className="blockBox stack" key={r.id}>
          <h3>{r.name}</h3>
          <p>
            {r.domain} · {r.department} · {r.student}
          </p>
          <p>
            {tr("T.C.")} {r.tc} · {r.phone}
          </p>
          <a
            target="_blank"
            rel="noreferrer"
            href={fileUrl(r.document, "student-docs")}
          >
            <img
              className="proof"
              src={fileUrl(r.document, "student-docs")}
              alt={tr("Öğrenci belgesi")}
            />
          </a>
          <div className="row">
            {[false, true].map((approve) => (
              <button
                className={approve ? "btn dark" : "outline"}
                key={String(approve)}
                onClick={() =>
                  run(async () => {
                    await command("review", {
                      id: r.id,
                      submitted: r.submitted,
                      approve,
                    });
                    await load();
                  })
                }
              >
                {approve ? tr("Onayla") : tr("Reddet")}
              </button>
            ))}
          </div>
        </div>
      ))}
      <a href="/ekip" className="outline">
        {tr("Ekip kartlarını düzenle")}
      </a>
    </div>
  );
}
export function Team() {
  const { t: tr } = useLanguage();

  const { state, run, refresh, notify } = useCampus();
  return (
    <section className="team">
      <UsersRound size={36} />
      <h1>{tr("Vitrin Kampüs ekibi")}</h1>
      <p>
        {tr(
          "Bir dönem kullandığın kitabı başka bir öğrenciye satabilir, bir günlük çekim için kamera kiralayabilirsin. Amacımız öğrencilerin kampüste güvenle buluşmasını ve eşyaların daha uzun süre kullanılmasını sağlamak.",
        )}
      </p>
      <div className="teamGrid">
        {state.team.map((m) => {
          return (
            <article key={m.slot}>
              <Code2 size={34} />
              <h2>{tr(m.name)}</h2>
              <p>{tr(m.department)}:</p>
              <strong>{tr(m.role)}</strong>
              {state.me?.admin && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const d = values(e.currentTarget);
                    run(async () => {
                      await command("editTeam", { ...d, slot: m.slot });
                      await refresh();
                      notify(tr("Kart kaydedildi."));
                    });
                  }}
                >
                  <label>
                    {tr("Ad soyad")}
                    <input name="name" required defaultValue={m.name} />
                  </label>
                  <label>
                    {tr("Bölüm")}
                    <input
                      name="department"
                      required
                      defaultValue={m.department}
                    />
                  </label>
                  <label>
                    {tr("Görev")}
                    <input name="role" required defaultValue={m.role} />
                  </label>
                  <button className="btn dark">{tr("Kaydet")}</button>
                </form>
              )}
            </article>
          );
        })}
      </div>

      <div className="teamShowcase">
        <article className="techCard techWide">
          <h2>Proje Tanıtımı — Vitrin Kampüs</h2>
          <p>
            Vitrin Kampüs, yalnızca doğrulanmış <code>.edu.tr</code> üniversite
            e-postalarına sahip öğrencilerin katılabildiği, kampüs içi ikinci el
            satış ve günlük kiralama pazaryeridir. Öğrenciler ders kitaplarını,
            elektronik cihazlarını, bisiklet veya kamp ekipmanlarını aynı ilanda
            hem satılık hem günlük kiralık olarak listeleyebilir; yapay zeka
            destekli görsel ilan asistanıyla saniyeler içinde ilan oluşturabilir
            ve kampüs içindeki ortak noktalarda güvenle teslim alabilir.
          </p>
          <div className="techBadges">
            <span>Canlı: vitrinkampus.vercel.app</span>
            <span>Sadece .edu.tr + 6 Haneli OTP</span>
            <span>Satış &amp; Günlük Kiralama</span>
            <span>AI Fotoğraf Analizi &amp; Tutanak</span>
          </div>
        </article>

        <article className="techCard">
          <h3>Yapay Zeka Modelleri &amp; API</h3>
          <ul>
            <li>
              <b>Uygulama İçi AI Analiz Modeli:</b> Groq API üzerinde{" "}
              <code>qwen/qwen3.8-27b</code> çoklu görsel (Vision) modeli. Yüklenen
              ürün fotoğraflarından marka, model, renk, kondisyon, ilan açıklaması
              ve tahmini ikinci el TL satış/kira fiyatını otomatik üretir; ayrıca
              kiralama teslim ve iade fotoğraflarını kıyaslayarak hasar raporu
              hazırlar.
            </li>
            <li>
              <b>Kodlama &amp; Geliştirme Sürecinde Kullanılan Modeller:</b>{" "}
              <b>Gemini Neon</b> ve <b>Astra 6.3</b> — mimari tasarım, ön-yüz
              bileşenleri, veritabanı şeması/RLS güvenliği, test doğrulama ve
              canlı dağıtım aşamalarında aktif olarak kullanıldı.
            </li>
          </ul>
        </article>

        <article className="techCard">
          <h3>Teknoloji Yığını &amp; Veritabanı</h3>
          <ul>
            <li>
              <b>Ön Yüz &amp; Uygulama Çatısı:</b> Next.js 16.5 (App Router),
              React 19, TypeScript 5.9, Tailwind CSS v4, Lucide Icons, Manrope
              Variable, 8 dil desteği ve varsayılan koyu tema.
            </li>
            <li>
              <b>Veritabanı &amp; Kimlik Doğrulama:</b> <b>Supabase</b>{" "}
              (PostgreSQL, Row Level Security, RPC fonksiyonları,{" "}
              <code>.edu.tr</code> DNS MX + 6 haneli OTP e-posta doğrulama ve
              özel Storage bucket'ları) + yerel testler için <b>PGlite</b>.
            </li>
            <li>
              <b>Yayın &amp; Sürüm Kontrolü:</b> <b>Vercel</b> (canlı barındırma
              ve otomatik dağıtım) ve <b>GitHub</b> (<code>barissakca/vitrinkampus</code>).
            </li>
          </ul>
        </article>

        <article className="techCard">
          <h3>Kullanılan API Anahtarları ve Güvenlik</h3>
          <ul>
            <li>
              <code>GROQ_API_KEY</code> — Groq Vision (<code>qwen/qwen3.8-27b</code>)
              sunucu tarafı görsel analiz ve hasar tutanağı çağrıları.
            </li>
            <li>
              <code>NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> — Supabase proje
              bağlantısı ve oturum yönetimi.
            </li>
            <li>
              <code>SUPABASE_SERVICE_ROLE_KEY</code> — Yalnızca sunucuda çalışan
              yetkili RPC ve veritabanı işlemleri.
            </li>
            <li>
              <code>IDENTITY_KEY</code> — HMAC-SHA256 tabanlı OTP oturum
              imzalama ve şifreleme anahtarı.
            </li>
          </ul>
          <small>
            Gizli anahtarlar kaynak kodda tutulmaz; yalnızca Vercel Environment
            Variables ve git-dışı <code>.env.local</code> üzerinden güvenli
            biçimde yönetilir.
          </small>
        </article>

        <article className="techCard">
          <h3>Bütçe ve Ücret Durumu</h3>
          <ul>
            <li>
              <b>Groq Vision API (qwen/qwen3.8-27b):</b> Ücretsiz (Free Tier —
              geliştirici hız limitli)
            </li>
            <li>
              <b>Supabase (PostgreSQL, Auth, Storage):</b> Ücretsiz (Free Plan)
            </li>
            <li>
              <b>Vercel (Canlı Yayın, HTTPS &amp; CDN):</b> Ücretsiz (Hobby Plan)
            </li>
            <li>
              <b>SMTP E-posta Gönderimi (Gmail App Password):</b> Ücretsiz
            </li>
            <li>
              <b>GitHub (Kaynak Kod Deposu):</b> Ücretsiz
            </li>
          </ul>
          <p className="techTotal">Toplam Proje Altyapı Maliyeti: 0 TL ($0)</p>
        </article>
      </div>

      <a href="/" className="btn orange">
        {tr("Vitrine dön")}
      </a>
    </section>
  );
}
