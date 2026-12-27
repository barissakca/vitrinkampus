import { useState } from "react";
import { isSampleListing } from "@/i18n/locales";
import { useLanguage } from "@/i18n/Preferences";
import {
  Check,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  MessageSquareText,
  Star,
  ChevronRight,
} from "lucide-react";
import { useCampus, command, values } from "./context";
import {
  attributes,
  fileUrl,
  grade,
  type Listing,
  type Seller,
  type Feedback,
} from "@/lib/common";
import { Media } from "./Media";

export function Avatar({ name, path }: { name: string; path?: string | null }) {
  return path ? (
    <img className="avatar" src={fileUrl(path)} alt={name} />
  ) : (
    <span className="avatar">
      {name?.slice(0, 1).toLocaleUpperCase("tr-TR")}
    </span>
  );
}
export function ProfileEditor({ done }: { done: () => void }) {
  const { t: tr } = useLanguage(),
    { state, run, refresh, notify, busy } = useCampus();
  const me = state.me!;
  const [photo, setPhoto] = useState(me.avatar || "");
  return (
    <form
      className="stack myEditor"
      onSubmit={(e) => {
        e.preventDefault();
        const d = values(e.currentTarget);
        run(async () => {
          await command("profile", { ...d, avatar: photo });
          await refresh();
          done();
          notify(tr("Profil kaydedildi."));
        });
      }}
    >
      <h2>{tr("Profilimi düzenle")}</h2>
      <div className="photoEditor">
        <Avatar name={me.display_name} path={photo} />
        <div>
          <b>{tr("Profil fotoğrafı")}</b>
          <Media bucket="market-media" onUpload={([p]) => setPhoto(p)} />
          {photo && (
            <button type="button" onClick={() => setPhoto("")}>
              {tr("Fotoğrafı kaldır")}
            </button>
          )}
        </div>
      </div>
      <div className="myNames">
        <label>
          {tr("Ad")}
          <input
            autoComplete="given-name"
            name="first_name"
            maxLength={50}
            required
            defaultValue={
              me.first_name ?? me.display_name.replace(/ .\.$/u, "")
            }
          />
        </label>
        <label>
          {tr("Soyad")}
          <input
            autoComplete="family-name"
            name="last_name"
            maxLength={50}
            required
            defaultValue={me.last_name ?? ""}
          />
        </label>
      </div>
      <label>
        {tr("Kullanıcı adı")}
        <input
          name="nickname"
          autoComplete="username"
          required
          defaultValue={me.nickname || ""}
          pattern="[a-zA-Z0-9_]{3,24}"
          placeholder="kampuslu_26"
        />
      </label>
      <small>
        {tr(
          "3–24 karakter. İngilizce harf, sayı ve alt çizgi kullan. Profilinde adın ve soyadının baş harfi görünür.",
        )}
      </small>
      <label>
        {tr("Hakkımda")}
        <textarea
          rows={3}
          name="bio"
          maxLength={250}
          defaultValue={me.bio || ""}
        />
      </label>
      <div className="myActions">
        <button className="btn orange" disabled={busy}>
          {tr("Profili kaydet")}
        </button>
        <button type="button" className="outline" onClick={done}>
          {tr("Vazgeç")}
        </button>
      </div>
    </form>
  );
}
export function CartButton({ item }: { item: Listing }) {
  const { t: tr } = useLanguage();

  const { state, run, refresh, open, notify } = useCampus();
  const present = state.cart.includes(item.id);
  return (
    <button
      className="outline"
      onClick={() => {
        if (
          present ||
          !state.me ||
          state.me.suspended ||
          state.me.status !== "verified"
        )
          return open("cart");
        run(async () => {
          await command("cart", { listing: item.id });
          await refresh();
          notify(tr("Sepetine eklendi."));
        });
      }}
    >
      <ShoppingCart size={18} />
      {present ? tr("Sepete git") : tr("Sepete ekle")}
    </button>
  );
}
function Stars({ value }: { value: number }) {
  return (
    <span className="starMeter" aria-label={value + " / 5"}>
      {[0, 1, 2, 3, 4].map((n) => (
        <span key={n}>
          <Star />
          <span
            style={{ width: Math.max(0, Math.min(1, value - n)) * 100 + "%" }}
          >
            <Star fill="currentColor" />
          </span>
        </span>
      ))}
    </span>
  );
}
function Rating({ initial }: { initial: number }) {
  const { t: tr, locale } = useLanguage();
  const [score, setScore] = useState(initial),
    [hover, setHover] = useState(0);
  return (
    <fieldset className="starField">
      <legend>{tr("Puanın")}</legend>
      <div className="pickStars" onMouseLeave={() => setHover(0)}>
        <Stars value={hover || score} />
        {Array.from({ length: 10 }, (_, i) => (i + 1) / 2).map((v) => (
          <input
            required
            key={v}
            type="radio"
            name="stars"
            aria-label={v + " " + tr("yıldız")}
            value={v}
            checked={score === v}
            onChange={() => setScore(v)}
            onMouseEnter={() => setHover(v)}
          />
        ))}
      </div>
      <output>{(hover || score).toLocaleString(locale)} / 5</output>
    </fieldset>
  );
}
function Entry({ comment: c, owner }: { comment: Feedback; owner: boolean }) {
  const { t: tr, locale } = useLanguage();

  const { state, run, refresh } = useCampus(),
    me = state.me;
  return (
    <article className="comment">
      <div className="between">
        <div className="sellerMini">
          <Avatar name={c.name} path={c.avatar} />
          <div>
            <b>{c.name}</b>
            {(c.rented || c.purchased) && (
              <div className="tradeBadges">
                {c.purchased && (
                  <span>
                    <Check size={13} />
                    {c.listing
                      ? tr("Bu ürünü satın aldı")
                      : tr("Bu satıcıdan ürün satın aldı")}
                  </span>
                )}
                {c.rented && (
                  <span>
                    <Check size={13} />
                    {c.listing
                      ? tr("Bu ürünü kiraladı")
                      : tr("Bu satıcıdan ürün kiraladı")}
                  </span>
                )}
              </div>
            )}
            <small>{new Date(c.created_at).toLocaleDateString(locale)}</small>
          </div>
        </div>
        {c.stars && <Stars value={c.stars} />}
        {(me?.id === c.author || me?.admin) && (
          <button
            aria-label={tr("Yorumu sil")}
            onClick={() => {
              if (confirm(tr("Yorum silinsin mi?")))
                run(async () => {
                  await command("removeComment", { id: c.id });
                  await refresh();
                });
            }}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <p>{c.body}</p>
      {c.reply && (
        <blockquote>
          <b>{tr("Satıcının yanıtı")}</b>
          <p>{c.reply}</p>
        </blockquote>
      )}
      {owner && (
        <details>
          <summary>{c.reply ? tr("Yanıtı düzenle") : tr("Yanıtla")}</summary>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const d = values(e.currentTarget),
                form = e.currentTarget;
              run(async () => {
                await command("reply", { id: c.id, ...d });
                await refresh();
                form.closest("details")?.removeAttribute("open");
              });
            }}
          >
            <textarea
              name="body"
              defaultValue={c.reply || ""}
              minLength={2}
              maxLength={700}
              required
            />
            <button className="outline">{tr("Yanıtı kaydet")}</button>
          </form>
        </details>
      )}
    </article>
  );
}
export function Discussion({
  seller,
  listing,
}: {
  seller: string;
  listing?: string;
}) {
  const { t: tr } = useLanguage();

  const { state, run, refresh, open, notify } = useCampus();
  const comments = state.comments.filter((x) =>
    listing ? x.listing === listing : x.seller === seller,
  );
  const own = state.me?.id === seller,
    mine = !listing ? comments.find((c) => c.author === state.me?.id) : null;
  return (
    <section id="comments" className="paper discussion stack">
      <h3>
        <MessageSquareText size={20} />
        {listing
          ? tr("Ürün yorumları ve sorular")
          : tr("Satıcı değerlendirmeleri")}{" "}
        ({comments.length})
      </h3>
      {!own &&
        (state.me?.status === "verified" && !state.me.suspended ? (
          <form
            className="stack compact"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                d = values(form);
              run(async () => {
                await command("comment", {
                  ...d,
                  ...(listing ? { listing } : { seller }),
                });
                await refresh();
                if (listing) form.reset();
                notify(tr("Yorum kaydedildi."));
              });
            }}
          >
            {!listing && (
              <Rating key={mine?.id || seller} initial={mine?.stars ?? 0} />
            )}
            <textarea
              required
              name="body"
              defaultValue={mine?.body || ""}
              minLength={2}
              maxLength={700}
              placeholder={
                listing
                  ? tr("Satıcıya bir soru sor veya ürüne yorum yap…")
                  : tr("Satıcıyla deneyimini paylaş…")
              }
            />
            <div className="between">
              <small>
                {tr("Yorumlar üyelere açıktır. İletişim bilgisi yazma.")}
              </small>
              <button className="btn dark">
                {mine ? tr("Güncelle") : tr("Yayınla")}
              </button>
            </div>
          </form>
        ) : (
          <button className="outline" onClick={() => open("profile")}>
            {tr("Yorum için")}{" "}
            {state.me ? tr("hesabını doğrula") : tr("giriş yap")}
          </button>
        ))}
      {comments.map((c) => (
        <Entry key={c.id} comment={c} owner={own} />
      ))}
      {!comments.length && <p>{tr("Henüz yorum yok.")}</p>}
    </section>
  );
}
export function ProductInfo({ item }: { item: Listing }) {
  const { t: tr, sample } = useLanguage();
  const isExample = useCampus().state.demo && isSampleListing(item);

  return (
    <>
      <div className="productExtras">
        <section className="paper stack">
          <h3>{tr("Ürün detayları")}</h3>
          <dl>
            {Object.entries({
              ...attributes,
              condition: "Durum",
              category: "Kategori",
            }).map(([k, label]) => {
              const value =
                k === "condition"
                  ? grade(item.condition)
                  : item[k as keyof typeof attributes];
              return value ? (
                <div key={k}>
                  <dt>{tr(label)}</dt>
                  <dd>
                    {k === "category" || k === "condition"
                      ? tr(value)
                      : isExample
                        ? sample(value)
                        : value}
                  </dd>
                </div>
              ) : null;
            })}
          </dl>
          <h3>{tr("Açıklama")}</h3>
          <p>{item.description}</p>
        </section>
        <aside className="protection">
          <div>
            <ShieldCheck />
            <h3>
              {tr("Vitrin Kampüs koruması")}
              <small>{tr("Alıcı ve satıcı için · Ödeme simülasyonu")}</small>
            </h3>
          </div>
          {[
            tr("Alıcı onaylayana kadar tutar havuzda bekler."),
            tr("Kiralamalarda teslim ve iade fotoğrafları kayıt altında."),
            tr("İki taraf da onaydan önce itiraz açıp aktarımı durdurabilir."),
          ].map((t) => (
            <p key={t}>
              <Check size={17} />
              {t}
            </p>
          ))}
          <a href="/sss">
            {tr("Teslim ve itiraz süreci")} <ChevronRight size={15} />
          </a>
        </aside>
      </div>
      <Discussion seller={item.owner} listing={item.id} />
    </>
  );
}
export function SellerHeader({
  seller: s,
  count,
}: {
  seller: Seller;
  count: number;
}) {
  const { t: tr } = useLanguage();

  const { state } = useCampus(),
    rows = state.comments.filter((x) => x.seller === s.id);
  return (
    <div
      className={"paper sellerHeader" + (s.banner ? " hasCover" : "")}
      style={
        s.banner
          ? {
              backgroundImage:
                "linear-gradient(90deg,#111d,#1117),url(" +
                fileUrl(s.banner) +
                ")",
            }
          : undefined
      }
    >
      <Avatar name={s.name} path={s.avatar} />
      <div>
        <h1>{s.nickname ? "@" + s.nickname : s.name}</h1>
        <p>
          {s.name} · {s.domain}
        </p>
        <p>{s.bio}</p>
        <div className="sellerStats">
          <b>
            {count} {tr("ilan")}
          </b>
          <b>
            {tr("Güven")} {s.trust}/100
          </b>
          <b>
            {rows.length > 0 && (
              <Stars
                value={rows.reduce((sum, x) => sum + x.stars, 0) / rows.length}
              />
            )}
            {rows.length
              ? (
                  rows.reduce((sum, x) => sum + x.stars, 0) / rows.length
                ).toFixed(1) + " / 5"
              : tr("Puan yok")}
          </b>
        </div>
      </div>
    </div>
  );
}
