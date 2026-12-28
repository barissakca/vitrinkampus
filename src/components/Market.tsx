"use client";
import { isSampleListing } from "@/i18n/locales";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useLanguage, Appearance } from "@/i18n/Preferences";
import type { LucideIcon } from "lucide-react";
import {
  ShoppingCart,
  Search,
  Heart,
  Plus,
  UserRound,
  LayoutGrid,
  Laptop,
  BookOpen,
  Bike,
  Guitar,
  Armchair,
  TentTree,
  Shirt,
  Shapes,
  ArrowDownUp,
  SlidersHorizontal,
  ChevronDown,
  GraduationCap,
  Tag,
  CalendarDays,
  Play,
  X,
  ArrowRight,
  ShieldCheck,
  Camera,
  Handshake,
  RotateCcw,
} from "lucide-react";
import {
  categories,
  attributes,
  grade,
  grades,
  fileUrl,
  type State,
  type Listing,
} from "@/lib/common";
import {
  CampusContext,
  request,
  command,
  useCampus,
  type Panel,
  type View,
} from "./context";
import { MessageAlerts } from "./MessageAlerts";
import dynamic from "next/dynamic";
const Admin = dynamic(() => import("./Admin").then((m) => m.Admin));
import { ProductInfo, SellerHeader, Discussion, Avatar } from "./Shop";
import { SiteFooter } from "./Frame";
const Info = dynamic(() => import("./Info").then((m) => m.Info));
const Login = dynamic(() => import("./Account").then((m) => m.Login));
const Team = dynamic(() => import("./Account").then((m) => m.Team));
import { Detail, Checkout } from "./Listing";

const icons = [
  LayoutGrid,
  Laptop,
  BookOpen,
  Bike,
  Guitar,
  Armchair,
  TentTree,
  Shirt,
  Shapes,
];
const heroSlides = ["/campus.webp", "/campus-2.webp", "/campus-3.webp"];

function HeroMedia() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(
      () => setIndex((i) => (i + 1) % heroSlides.length),
      4500,
    );
    return () => clearInterval(t);
  }, [paused]);
  return (
    <>
      {heroSlides.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          className={i === index ? "heroSlide active" : "heroSlide"}
          fetchPriority={i === 0 ? "high" : undefined}
          aria-hidden={i !== index}
        />
      ))}
      <span
        className="heroDots"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {heroSlides.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={`Slayt ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            onClick={() => setIndex(i)}
          />
        ))}
      </span>
    </>
  );
}

const labels = ["Tüm İlanlar", ...categories];
const blank: State = {
  comments: [],
  cart: [],
  sellers: [],
  items: [],
  favorites: [],
  busy: [],
  orders: [],
  messages: [],
  me: null,
  demo: false,
  team: [],
  ai: false,
};
import { campus } from "@/lib/universities";
export { campus };
import { days } from "@/lib/common";
import {
  matches,
  similar,
  emptyFilter,
  notices,
  validDates,
} from "@/lib/discovery";
import {
  DiscoveryFilters,
  SaveSearch,
  Alerts,
  Report,
  ExtraInfo,
  Watch,
} from "./Discovery";
import { Bell, Bookmark, ClipboardList } from "lucide-react";
export function Brand() {
  const { theme } = useLanguage();
  return (
    <a className="brand vkBrand" href="/">
      <img
        src={theme === "dark" ? "/vk-koyu.svg" : "/vk-acik.svg"}
        alt="Vitrin Kampüs"
        width="1869"
        height="360"
      />
    </a>
  );
}
function Card({
  item,
  start = "",
  end = "",
  watch = false,
}: {
  item: Listing;
  start?: string;
  end?: string;
  watch?: boolean;
}) {
  const { t: tr, money } = useLanguage();

  const { state, favorite } = useCampus(),
    saved = state.favorites.includes(item.id);
  return (
    <article className="card">
      <a
        className="item"
        href={
          "/urun/" +
          item.id +
          (start && end ? "?" + new URLSearchParams({ start, end }) : "")
        }
      >
        <div className="cover">
          <img src={fileUrl(item.media[0])} alt={item.title} />
          <div className="labels">
            {item.sale && (
              <span className="saleLabel">
                <Tag size={13} />
                {tr("Satılık")}
              </span>
            )}
            {item.rent && (
              <span className="rentLabel">
                <CalendarDays size={13} />
                {tr("Kiralık")}
              </span>
            )}
          </div>
        </div>
        <div className="info">
          <h3>{item.title}</h3>
          <div className="price">
            {item.sale && <b>{money(item.sale)}</b>}
            {item.rent && (
              <b>
                {money(item.rent)}
                <small> {tr("/ gün")}</small>
              </b>
            )}
          </div>
          {item.rent && validDates(start, end) && (
            <small className="vkTotal">
              {days(start, end)} gün · {money(days(start, end) * item.rent)}
            </small>
          )}
          <div className="uni">
            <GraduationCap size={17} />
            {campus(item.domain)}
            {item.details?.campus && " · " + item.details.campus}
          </div>
        </div>
      </a>
      {watch && saved && <Watch item={item} />}
      <button
        aria-label={saved ? tr("Favorilerden çıkar") : tr("Favorilere ekle")}
        className={"heart " + (saved ? "saved" : "")}
        onClick={() => favorite(item)}
      >
        <Heart size={19} fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
function Modal({ children }: { children: React.ReactNode }) {
  const { t: tr } = useLanguage();

  const { close, view, busy } = useCampus(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      className={view?.panel === "admin" ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (!busy && e.target === ref.current) close();
      }}
    >
      {busy && <div className="progress" />}
      <div inert={busy} className="sheet">
        <button aria-label={tr("Kapat")} className="close icon" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export default function Market({
  page = "Vitrin",
  id = "",
  editor,
}: {
  page?: string;
  id?: string;
  editor?: React.ReactNode;
}) {
  const { t: tr, locale, lang, errorText, sample } = useLanguage();

  useEffect(() => {
    document.title =
      "Vitrin Kampüs | " +
      tr(
        (
          {
            Vitrin: "Öğrenciden öğrenciye",
            Ürün: "İlan detayları",
            Satıcı: "Satıcı profili",
            SSS: "Sıkça sorulan sorular",
            KVKK: "KVKK aydınlatma metni",
            Çerezler: "Çerez politikası",
            Sözleşme: "Kullanıcı sözleşmesi",
          } as Record<string, string>
        )[page] || page,
      );
  }, [page, tr]);

  const home = page === "Vitrin",
    sellerPage = page === "Satıcı",
    favoritesPage = page === "Favorilerim",
    catalog = home || sellerPage || favoritesPage;
  const [rawState, setState] = useState(blank),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [busy, setBusy] = useState(false);

  // Localize the built-in examples only. Keep filter values stable across languages.
  const state = useMemo(
    () =>
      rawState.demo
        ? {
            ...rawState,
            items: rawState.items.map((item) =>
              isSampleListing(item)
                ? {
                    ...item,
                    title: sample(item.title),
                    description: sample(item.description),
                  }
                : item,
            ),
          }
        : rawState,
    [rawState, sample],
  );
  const [view, setView] = useState<View | null>(null),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState(0),
    [mode, setMode] = useState(0),
    [sort, setSort] = useState("En yeni"),
    [saved, setSaved] = useState(favoritesPage),
    [filter, setFilter] = useState(emptyFilter);
  const search = useRef<HTMLInputElement>(null),
    seq = useRef(0);
  // Coalesce initial/background reads for this mounted page only.
  // Mutations must always obtain a new snapshot, even during a poll.
  const reading = useRef<Promise<void> | null>(null);
  const refresh = useCallback(async () => {
    const n = ++seq.current;
    try {
      const result = await request("market");
      if (seq.current === n) {
        setState(result);
        setError("");
      }
    } finally {
      if (seq.current === n) setLoading(false);
    }
  }, []);
  const read = useCallback(() => {
    if (!reading.current)
      reading.current = refresh().finally(() => {
        reading.current = null;
      });
    return reading.current;
  }, [refresh]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (home) {
      setFilter(
        Object.fromEntries(
          Object.keys(emptyFilter).map((k) => [k, params.get(k) || ""]),
        ) as typeof emptyFilter,
      );
      setQuery(params.get("q") || "");
      setMode(Number(params.get("mode")) || 0);
      setCategory(Math.max(0, labels.indexOf(params.get("category") || "")));
      setSaved(params.get("saved") === "1");
    }
    const initial = read();
    const version = seq.current;
    initial.catch((e) => {
      if (version === seq.current) setError(e.message);
    });
    const key = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !document.querySelector("dialog") &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName || "")
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [read]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4300);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!state.me) return;
    const live = page === "Mesajlar" || page === "Hesabım";
    if (
      !live &&
      !state.searches?.length &&
      !state.favorites.length &&
      !state.wanted?.some((w) => w.member === state.me?.id)
    )
      return;
    const timer = setInterval(
      () => {
        if (!document.hidden && !busy) read().catch(() => {});
      },
      live ? 3000 : 30000,
    );
    return () => clearInterval(timer);
  }, [
    read,
    page,
    view,
    busy,
    state.me?.id,
    state.searches?.length,
    state.favorites.length,
    state.wanted?.length,
  ]);
  const me = state.me,
    verified = me?.status === "verified" && !me.suspended;
  function open(panel: Panel, params: Omit<View, "panel"> = {}) {
    if (
      panel === "save" &&
      mode === 2 &&
      (filter.start || filter.end) &&
      !validDates(filter.start, filter.end)
    )
      return setToast(
        "Aramayı kaydetmeden önce geçerli bir tarih aralığı seç.",
      );
    setToast("");
    if (["cart", "checkout", "profile"].includes(panel) && !verified)
      panel = me ? "profile" : "login";
    if (panel === "profile" && me) {
      location.assign("/hesabim");
      return;
    }
    if (panel === "cart") return location.assign("/sepetim");
    setView({ panel, ...params });
  }
  function close() {
    setView(null);
    setToast("");
  }
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setToast("");
    try {
      await fn();
    } catch (e) {
      setToast(
        e instanceof Error ? errorText(e.message) : tr("Tekrar deneyin."),
      );
    } finally {
      setBusy(false);
    }
  }
  function favorite(item: Listing) {
    if (!verified) return open("profile");
    run(async () => {
      await command("favorite", { listing: item.id });
      await refresh();
    });
  }
  const reset = () => {
    setMode(0);
    setSaved(favoritesPage);
    setCategory(0);
    setFilter(emptyFilter);
    setQuery("");
    setSort("En yeni");
  };
  const scope = state.items.filter(
    (x) =>
      x.active &&
      (!sellerPage || x.owner === id) &&
      (!favoritesPage || state.favorites.includes(x.id)),
  );
  const scoped = sellerPage || favoritesPage;
  const hasCategory = (i: number) =>
    !scoped || !i || scope.some((x) => x.category === labels[i]);
  const hasMode = (i: number) =>
    !scoped || !i || scope.some((x) => (i === 1 ? x.sale : x.rent));
  const price = (x: Listing) => Number(mode === 2 ? x.rent : x.sale || x.rent);
  const criteria = {
    ...filter,
    q: query,
    category: labels[category],
    mode: String(mode),
  };
  const items = scope.filter(
    (x) =>
      (!saved || state.favorites.includes(x.id)) &&
      matches(
        x,
        criteria,
        state.busy,
        [
          tr(x.category),
          ...(state.demo
            ? [sample(x.model), sample(x.product_type), sample(x.color)]
            : []),
        ].join(" "),
      ),
  );
  const unread = useMemo(
    () => notices(state, String).filter((n) => !n.read).length,
    [state],
  );
  function pickMode(i: number) {
    setMode(i);
    if (i !== 2) setFilter((f) => ({ ...f, start: "", end: "" }));
  }
  function pickCategory(i: number) {
    setCategory(i);
    setFilter((f) => ({
      ...f,
      product_type: "",
      author: "",
      course: "",
      year: "",
      isbn: "",
      notes: "",
    }));
  }
  if (sort !== "En yeni")
    items.sort(
      (a, b) => (price(a) - price(b)) * (sort === "Artan fiyat" ? 1 : -1),
    );
  const activeFilter = Object.values(filter).some(Boolean);
  const current = state.items.find(
    (x) =>
      x.id === id &&
      (x.active ||
        (x.sold &&
          !x.deleted &&
          !x.hidden &&
          (x.owner === me?.id ||
            state.orders.some(
              (o) => o.listing === id && o.status === "Tamamlandi",
            )))),
  );
  const seller = state.sellers.find((x) => x.id === id);
  const go = (extra: Record<string, string> = {}) =>
    location.assign(
      "/?" +
        new URLSearchParams(
          Object.entries({
            ...filter,
            q: query,
            category: labels[category],
            mode: String(mode),
            ...extra,
          }).filter(([, v]) => !!v),
        ).toString(),
    );
  const filters = (mobile: boolean) => (
    <form
      className="filters stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!catalog) return go();
        if (mobile) close();
        document
          .querySelector(".tools")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      <div className="between">
        <h3>
          <SlidersHorizontal size={17} />
          {tr("Filtreler")}
        </h3>
        <button type="button" onClick={reset}>
          {tr("Temizle")}
        </button>
      </div>
      <label>
        {tr("İlan tipi")}
        <select value={mode} onChange={(e) => pickMode(+e.target.value)}>
          <option value="0">{tr("Tümü")}</option>
          {hasMode(1) && <option value="1">{tr("Satılık")}</option>}
          {hasMode(2) && <option value="2">{tr("Kiralık")}</option>}
        </select>
      </label>
      <label>
        {tr("Kategori")}
        <select
          value={category}
          onChange={(e) => pickCategory(+e.target.value)}
        >
          {labels.map(
            (label, i) =>
              hasCategory(i) && (
                <option key={label} value={i}>
                  {tr(label)}
                </option>
              ),
          )}
        </select>
      </label>
      <div>
        <b>{tr("Fiyat (₺)")}</b>
        <div className="row">
          {(["min", "max"] as const).map((k) => (
            <input
              key={k}
              aria-label={
                k === "min" ? tr("En düşük fiyat") : tr("En yüksek fiyat")
              }
              placeholder={k === "min" ? tr("En az") : tr("En çok")}
              min="0"
              step="0.01"
              type="number"
              value={filter[k]}
              onChange={(e) => setFilter({ ...filter, [k]: e.target.value })}
            />
          ))}
        </div>
        <small>
          {mode === 2
            ? tr("Günlük kira bedeli")
            : mode === 1
              ? tr("Satış fiyatı")
              : tr("İki fiyatlı ilanlarda satış fiyatı")}
        </small>
      </div>
      <DiscoveryFilters
        key={filter.domain}
        f={filter}
        set={setFilter}
        mode={mode}
        category={labels[category]}
        scope={scope}
        scoped={scoped}
        seller={sellerPage}
      />
      {(
        ["product_type", "brand", "model", "size", "color", "score"] as const
      ).map((k) => {
        const options =
          k === "score"
            ? scoped
              ? Array.from(new Set(scope.map((x) => grade(x.condition))))
              : Object.values(grades).reverse()
            : Array.from(new Set(scope.map((x) => x[k]).filter(Boolean))).sort(
                (a, b) => a.localeCompare(b, locale),
              );
        if (scoped && !options.length) return null;
        return (
          <label key={k}>
            {k === "score" ? tr("Kozmetik durum") : tr(attributes[k])}
            <select
              aria-label={
                k === "score" ? tr("Kozmetik durum") : tr(attributes[k])
              }
              value={filter[k]}
              onChange={(e) => setFilter({ ...filter, [k]: e.target.value })}
            >
              <option value="">{tr("Tümü")}</option>
              {options.map((v) => (
                <option key={v} value={v}>
                  {k === "score" ? tr(v) : state.demo ? sample(v) : v}
                </option>
              ))}
            </select>
          </label>
        );
      })}
      <button className="btn dark">
        {catalog
          ? lang === "tr"
            ? items.length + " ilanı göster"
            : tr("ilanı göster") + " (" + items.length + ")"
          : tr("İlanlarda ara")}
      </button>
    </form>
  );
  const message = toast && (
    <div role="status" className="toast" onClick={() => setToast("")}>
      {toast}
    </div>
  );
  return (
    <CampusContext.Provider
      value={{
        state,
        view,
        open,
        close,
        busy,
        run,
        refresh,
        notify: setToast,
        favorite,
      }}
    >
      <header>
        <div className="wrap top">
          <Brand />
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (!catalog) go();
            }}
          >
            <Search size={20} />
            <input
              aria-label={tr("İlan ara")}
              ref={search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr("İlan, ürün veya üniversite ara...")}
            />
            {query ? (
              <button
                aria-label={tr("Temizle")}
                type="button"
                onClick={() => setQuery("")}
              >
                <X size={18} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </form>
          <Appearance />
          <nav>
            {verified && (
              <button
                className="icon vkBell"
                aria-label="Bildirimler"
                onClick={() => open("alerts")}
              >
                <Bell />
                {!!unread && <b>{unread}</b>}
              </button>
            )}
            <button
              aria-label={tr("Favorilerim")}
              className={"icon " + (saved ? "saved" : "")}
              onClick={() => {
                if (!verified) return open("profile");
                location.assign("/favorilerim");
              }}
            >
              <Heart fill={saved ? "currentColor" : "none"} />
            </button>
            <button
              className="icon cartIcon"
              aria-label={tr("Sepetim")}
              onClick={() => open("cart")}
            >
              <ShoppingCart />
              {!!state.cart.length && <b>{state.cart.length}</b>}
            </button>
            {verified && (
              <MessageAlerts
                key={me.id}
                me={me.id}
                messages={state.messages}
                inbox={page === "Mesajlar"}
              />
            )}
            <button
              className="login"
              aria-label={me ? tr("Hesabım") : tr("Giriş yap")}
              onClick={() => open("profile")}
            >
              {me?.avatar && !me.suspended ? (
                <Avatar name={me.display_name} path={me.avatar} />
              ) : (
                <UserRound size={20} />
              )}
              <span>{me ? tr("Hesabım") : tr("Giriş yap")}</span>
            </button>
            <button
              className="btn orange"
              onClick={() => {
                if (page === "İlan ver")
                  window.scrollTo({ top: 0, behavior: "smooth" });
                else location.assign("/ilan-ver");
              }}
            >
              <Plus size={21} />
              {tr("İlan ver")}
            </button>
          </nav>
        </div>
        {!editor && (
          <div className="bar">
            <div className="wrap categories">
              {labels.map((label, i) => {
                if (!hasCategory(i)) return null;
                const Icon = icons[i];
                return (
                  <button
                    key={i}
                    className={category === i ? "chosen" : ""}
                    onClick={() =>
                      catalog ? pickCategory(i) : go({ category: label })
                    }
                  >
                    <Icon size={19} />
                    {tr(label)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>
      <main className="wrap">
        {error && (
          <p className="warning">
            {errorText(error)}{" "}
            <button onClick={() => run(refresh)}>{tr("Tekrar dene")}</button>
          </p>
        )}
        {home && !query && !category && !saved && !filter.product_type && (
          <section className="hero">
            <HeroMedia />
            <div>
              <h1>
                {tr("Kampüste al, sat,")}{" "}
                <em>
                  {tr("kirala.")}
                  <svg viewBox="0 0 150 12" preserveAspectRatio="none">
                    <path
                      d="M2 10Q64 -2 147 6"
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </em>
              </h1>
              <p>{tr("Öğrenci alsın, öğrenci versin, öğrenci kazansın.")}</p>
              <button className="btn dark" onClick={() => open("how")}>
                <span className="play">
                  <Play size={10} fill="currentColor" />
                </span>
                {tr("Nasıl çalışır?")}
              </button>
            </div>
          </section>
        )}

        {editor ? (
          loading ? (
            <p className="editorLoading">{tr("Yükleniyor…")}</p>
          ) : (
            editor
          )
        ) : (
          <div className="layout">
            <aside className="filterRail paper">{filters(false)}</aside>
            <section className="content">
              {!catalog && (
                <button
                  className="outline mobileFilters"
                  onClick={() => open("filter")}
                >
                  <SlidersHorizontal size={16} />
                  {tr("İlanları filtrele")}
                </button>
              )}
              {!home && (
                <div className="crumb">
                  <a href="/">Vitrin</a> / {tr(page)}
                </div>
              )}
              {page === "Ekip" ? (
                <Team />
              ) : !catalog && page !== "Ürün" ? (
                <Info page={page} />
              ) : !home && loading ? (
                <p>{tr("Yükleniyor…")}</p>
              ) : (page === "Ürün" && !current) || (sellerPage && !seller) ? (
                <div className="empty">
                  <h3>
                    {verified || state.demo
                      ? tr("Bu sayfa artık erişilebilir değil.")
                      : tr("Önce öğrenci hesabını doğrula.")}
                  </h3>
                  {!verified && (
                    <button
                      className="btn dark"
                      onClick={() => open("profile")}
                    >
                      {tr("Hesabıma git")}
                    </button>
                  )}
                  <a href="/">{tr("Vitrine dön")}</a>
                </div>
              ) : current && page === "Ürün" ? (
                <>
                  <section className="paper product">
                    <Detail product={current} />
                  </section>
                  <ExtraInfo item={current} />
                  <ProductInfo item={current} />
                  <Related item={current} />
                </>
              ) : (
                <>
                  {sellerPage && seller && (
                    <SellerHeader
                      seller={seller}
                      count={
                        state.items.filter((x) => x.active && x.owner === id)
                          .length
                      }
                    />
                  )}
                  {home && (
                    <div className="vkBar">
                      <a href="/araniyor">
                        <ClipboardList size={18} />
                        Aranıyor <small>{state.wanted?.length || ""}</small>
                      </a>
                      <button
                        onClick={() => open(verified ? "save" : "profile")}
                      >
                        <Bookmark size={17} />
                        Aramayı kaydet
                      </button>
                    </div>
                  )}
                  <div className="tools">
                    <h2>
                      {sellerPage
                        ? tr("Satıcının ilanları")
                        : saved
                          ? tr("Favorilerim")
                          : query
                            ? tr("Arama sonuçları")
                            : filter.product_type
                              ? sample(filter.product_type)
                              : category
                                ? tr(labels[category])
                                : tr("Güncel ilanlar")}
                    </h2>
                    <div className="tabs">
                      {["Tümü", "Satılık", "Kiralık"].map(
                        (label, i) =>
                          hasMode(i) && (
                            <button
                              key={i}
                              className={mode === i ? "active" : ""}
                              onClick={() => pickMode(i)}
                            >
                              {tr(label)}
                            </button>
                          ),
                      )}
                    </div>
                    <div className="sort">
                      <button
                        aria-label={tr("Filtrele")}
                        className={
                          "outline mobileFilters " +
                          (activeFilter ? "saved" : "")
                        }
                        onClick={() => open("filter")}
                      >
                        <SlidersHorizontal size={17} />
                        {tr("Filtrele")}
                      </button>
                      <label className="outline">
                        <ArrowDownUp size={17} />
                        <select
                          aria-label={tr("Sıralama")}
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                        >
                          {["En yeni", "Artan fiyat", "Azalan fiyat"].map(
                            (s) => (
                              <option key={s} value={s}>
                                {tr(s)}
                              </option>
                            ),
                          )}
                        </select>
                        <ChevronDown size={16} />
                      </label>
                    </div>
                  </div>
                  {mode === 2 &&
                    (filter.start || filter.end) &&
                    !validDates(filter.start, filter.end) && (
                      <p className="warning">
                        Müsaitliği görmek için başlangıç ve bitiş tarihlerini
                        seç. En fazla 366 gün kiralayabilirsin.
                      </p>
                    )}
                  <section className="gridList">
                    {items.map((item) => (
                      <Card
                        item={item}
                        key={item.id}
                        watch={favoritesPage}
                        start={mode === 2 ? filter.start : ""}
                        end={mode === 2 ? filter.end : ""}
                      />
                    ))}
                  </section>
                  {loading ? (
                    <div className="gridList">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="skeleton" />
                      ))}
                    </div>
                  ) : (
                    !items.length &&
                    !(
                      mode === 2 &&
                      (filter.start || filter.end) &&
                      !validDates(filter.start, filter.end)
                    ) && (
                      <div className="empty">
                        {!verified && !state.demo ? (
                          <>
                            <ShieldCheck />
                            <h3>
                              {tr("İlanlar doğrulanmış öğrencilere açık")}
                            </h3>
                            <button
                              className="btn dark"
                              onClick={() => open("profile")}
                            >
                              {me
                                ? tr("Başvurumu görüntüle")
                                : tr("Üniversite e-postanla giriş yap")}
                              <ArrowRight size={16} />
                            </button>
                          </>
                        ) : (
                          <>
                            <Search />
                            <h3>
                              {saved
                                ? tr("Burada henüz bir favorin yok.")
                                : tr("Bu seçimle eşleşen ilan yok.")}
                            </h3>
                            <button
                              className="outline"
                              onClick={() =>
                                favoritesPage ? location.assign("/") : reset()
                              }
                            >
                              <RotateCcw size={16} />
                              {tr("Tüm ilanları göster")}
                            </button>
                          </>
                        )}
                      </div>
                    )
                  )}
                  {sellerPage && seller && <Discussion seller={seller.id} />}
                </>
              )}
            </section>
          </div>
        )}
      </main>
      <SiteFooter page={page} brand={<Brand />} />
      {busy && <div className="progress" />}
      {view ? (
        <Modal key={view.panel}>
          {view.panel === "how" && (
            <div className="stack">
              <h2>{tr("Nasıl çalışır?")}</h2>
              {(
                [
                  [
                    ShieldCheck,
                    tr("Öğrenci hesabını doğrula"),
                    tr(
                      "Üniversite e-postanı onayla ve öğrenci belgenle başvur.",
                    ),
                  ],
                  [
                    Camera,
                    tr("İlan ver veya keşfet"),
                    tr(
                      "Eşyanı sat, günlük kirala ya da iki fiyatı birlikte sun. Mesajla anlaş, teklif ver.",
                    ),
                  ],
                  [
                    Handshake,
                    tr("Kampüste buluş"),
                    tr(
                      "Ortak bir nokta seç. Alıcı onayladığında simülasyon bakiyesi satıcıya aktarılır.",
                    ),
                  ],
                ] as [LucideIcon, string, string][]
              ).map(([Icon, title, text]) => (
                <div className="step" key={title}>
                  <Icon />
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
              <button
                className="btn orange"
                onClick={() => (me ? close() : open("login"))}
              >
                {me ? tr("Anladım") : tr("Giriş yap")}
              </button>
            </div>
          )}
          {view.panel === "filter" && filters(true)}

          {view.panel === "report" && <Report />}
          {view.panel === "save" && <SaveSearch filters={criteria} />}
          {view.panel === "alerts" && <Alerts />}
          {view.panel === "login" && <Login />}
          {view.panel === "admin" && me?.admin && <Admin />}
          {view.panel === "detail" && <Detail />}
          {view.panel === "checkout" && <Checkout />}
          {message}
        </Modal>
      ) : (
        message
      )}
    </CampusContext.Provider>
  );
}

function Related({ item }: { item: Listing }) {
  const { state } = useCampus();
  const rows = similar(item, state.items);
  return rows.length ? (
    <section className="stack vkRelated">
      <h2>Benzer ilanlar</h2>
      <div className="gridList">
        {rows.map((x) => (
          <Card key={x.id} item={x} />
        ))}
      </div>
    </section>
  ) : null;
}
