import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/i18n/Preferences";
import { Cookie, ChevronRight } from "lucide-react";
import { useCampus, request } from "./context";
import { popularCategories } from "@/lib/subcategories";
export function SiteFooter({
  page,
  brand,
}: {
  page: string;
  brand: React.ReactNode;
}) {
  const { t: tr, sample } = useLanguage();

  const { open, state, notify } = useCampus(),
    [show, setShow] = useState(false),
    [pending, setPending] = useState(false),
    tracked = useRef(false);
  const record = (action: string) =>
    request("preferences", {
      action,
      page,
      device: innerWidth < 768 ? "Mobil" : "Masaüstü",
    });
  useEffect(() => {
    const choice = document.cookie.match(
      /(?:^|; )vk-choice=(allow|deny)(?:;|$)/,
    )?.[1];
    setShow(!choice);
    if (choice === "allow" && !tracked.current) {
      tracked.current = true;
      record("view").catch(() => {});
    }
  }, []);
  async function decide(action: string) {
    setPending(true);
    try {
      await record(action);
      setShow(false);
    } catch {
      if (action === "deny") {
        document.cookie =
          "vk-choice=deny; Path=/; SameSite=Lax; Max-Age=15552000";
        setShow(false);
      }
      notify(
        tr("Tercih sunucuya kaydedilemedi. Çerez ayarlarından tekrar deneyin."),
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <footer>
        <section
          className="wrap popularCategories"
          aria-labelledby="popular-heading"
        >
          <h3 id="popular-heading">{tr("En popüler kategoriler")}</h3>
          <div>
            {popularCategories.map((type) => (
              <a key={type} href={"/?product_type=" + encodeURIComponent(type)}>
                {sample(type)}
              </a>
            ))}
          </div>
        </section>
        <div className="wrap footGrid">
          <section>
            {brand}
            <p>
              {tr(
                "Öğrenciden öğrenciye ikinci el alışveriş ve günlük kiralama.",
              )}
            </p>
            {state.demo && <small>{tr("Yerel demo · Örnek veriler")}</small>}
          </section>
          <section>
            <h3>Vitrin Kampüs</h3>
            <a href="/">{tr("İlanları keşfet")}</a>
            <a href="/hakkimizda">{tr("Hakkımızda")}</a>
            <a className="footerTeam" href="/ekip">
              {tr("Ekibimiz")}
            </a>
          </section>
          <section>
            <h3>{tr("Yardım")}</h3>
            <a href="/sss">{tr("Sıkça sorulan sorular")}</a>
            <button onClick={() => open("how")}>{tr("Nasıl çalışır?")}</button>
            <button onClick={() => open("profile")}>
              {tr("Hesabım ve siparişlerim")}
            </button>
          </section>
          <section>
            <h3>{tr("Gizlilik ve koşullar")}</h3>
            <a href="/kullanici-sozlesmesi">{tr("Kullanıcı sözleşmesi")}</a>
            <a href="/kvkk">{tr("KVKK aydınlatma metni")}</a>
            <a href="/cerezler">{tr("Çerez politikası")}</a>
            <button onClick={() => setShow(true)}>
              {tr("Çerez ayarları")}
            </button>
          </section>
        </div>
        <div className="wrap copyright">
          {tr("© 2026 Vitrin. Öğrencilere özel ikinci el platformu.")}
        </div>
      </footer>
      {show && (
        <aside aria-label={tr("Çerez tercihleri")} className="cookieBar">
          <div className="wrap">
            <Cookie />
            <div>
              <b>{tr("Çerez tercihlerin")}</b>
              <p>
                {tr(
                  "Oturum için gerekli çerezleri kullanıyoruz. İzin verirsen sayfa ve cihaz türüne göre ziyaretleri ölçeriz.",
                )}{" "}
                <a href="/cerezler">
                  {tr("Ayrıntılar")} <ChevronRight size={13} />
                </a>
              </p>
            </div>
            <div className="cookieActions">
              <button
                disabled={pending}
                className="outline"
                onClick={() => decide("deny")}
              >
                {tr("Çerezleri reddet")}
              </button>
              <button
                disabled={pending}
                className="outline"
                onClick={() => decide("allow")}
              >
                {tr("Tüm çerezleri kabul et")}
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
