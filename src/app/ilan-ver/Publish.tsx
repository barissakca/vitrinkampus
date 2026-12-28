"use client";
import { useState, useEffect, useReducer, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Images,
  Check,
  ChevronRight,
  Sparkles,
  GraduationCap,
  ScanLine,
  LoaderCircle,
  Eye,
  Undo2,
  Tag,
  CalendarDays,
  ShieldCheck,
  X,
  ImageUp,
} from "lucide-react";
import { useLanguage } from "@/i18n/Preferences";
import { subcategories, canonicalType } from "@/lib/subcategories";
import { EditorExtras } from "@/components/Discovery";
import {
  places,
  type Details,
  categories,
  grades,
  fileUrl,
  attributes,
} from "@/lib/common";
import { useCampus, request, command } from "@/components/context";
import { Media } from "@/components/Media";
import {
  photoKey,
  emptyFields,
  emptyDraft,
  fields,
  priceInvalidated,
  updateDraft,
  type Fields,
} from "./draft";

const modes = ["Sadece Satılık", "Sadece Kiralık", "İkisi Birden"];
const lengths = { brand: 70, model: 80, product_type: 70, color: 40, size: 32 };
import type { Listing } from "@/lib/common";
export default function Publish({ editId }: { editId?: string }) {
  const { state } = useCampus();
  const verified = state.me?.status === "verified" && !state.me.suspended;
  const item = state.items.find(
    (x) =>
      x.id === editId &&
      x.owner === state.me?.id &&
      !x.deleted &&
      !x.hidden &&
      !x.sold,
  );
  const { t: tr } = useLanguage();
  if (editId && !item)
    return (
      <a className="btn dark" href="/hesabim">
        {tr("Hesabım")}
      </a>
    );
  return (
    <Editor
      key={editId || state.me?.id || "guest"}
      item={item}
      verified={verified}
    />
  );
}
function Editor({ verified, item }: { verified: boolean; item?: Listing }) {
  const { t: tr, money, lang, errorText, sample } = useLanguage();
  const { state, run, busy, notify, open } = useCampus();
  const [draft, dispatch] = useReducer(
    updateDraft,
    item
      ? {
          hint: null,
          media: item.media,
          manual: Object.fromEntries(
            (Object.keys(emptyFields) as (keyof typeof emptyFields)[]).map(
              (k) => [k, String(item[k] ?? "")],
            ),
          ),
        }
      : emptyDraft,
  );
  const { media, hint } = draft;
  const key = photoKey(media);
  const paths = media.filter((p) => p.endsWith(".jpg"));
  const [auto, setAuto] = useState(false),
    [mode, setMode] = useState(
      item ? (item.sale ? (item.rent ? 2 : 0) : 1) : 2,
    ),
    [deposit, setDeposit] = useState(item?.deposit || "");
  const [info, setInfo] = useState<Details>(item?.details || {});
  const [analyzing, setAnalyzing] = useState(false),
    [failure, setFailure] = useState("");
  const processed = useRef(""),
    done = useRef(false);
  const data = fields(draft, tr),
    cover = media[0] && !media[0].endsWith(".mp4") ? media[0] : "";
  const [custom, setCustom] = useState(false);
  const options = subcategories[data.category] ?? [];
  const type = canonicalType(data.product_type);
  const other =
    custom ||
    (!options.includes(type) && !!type) ||
    (!options.length && !!data.category);
  const sale = mode !== 1,
    rent = mode !== 0;
  const pricesVisible =
    hint && !priceInvalidated(hint, draft.manual) && (hint.sale || hint.rent);
  const reviewFields = (["model", "color"] as const).filter(
    (k) =>
      hint?.review === "phone" ||
      (!hint?.[k] && hint?.category === "Elektronik"),
  );
  const details =
    data.title.trim().length >= 3 &&
    data.description.trim().length >= 5 &&
    !!data.category &&
    !!data.condition;
  const validPrice = (s: string) =>
    Number(s) >= 0.01 &&
    Number(s) <= 99999999.99 &&
    +Number(s).toFixed(2) === Number(s);
  const priced =
    (!sale || validPrice(data.sale)) && (!rent || validPrice(data.rent));
  const steps = [
    { id: "photos", title: tr("Fotoğraf ve video"), ok: !!cover },
    { id: "details", title: tr("Ürün bilgileri"), ok: details },
    { id: "pricing", title: tr("Fiyatlandırma"), ok: priced },
  ];
  const dirty =
    verified &&
    (!item ||
      (info !== item.details && !!Object.keys(info).length) ||
      draft.media !== item.media ||
      Object.entries(data).some(
        ([k, v]) => String(item[k as keyof Listing] ?? "") !== v,
      ) ||
      deposit !== (item.deposit || "") ||
      sale !== !!item.sale ||
      rent !== !!item.rent) &&
    (!!media.length || Object.keys(draft.manual).length > 0 || !!deposit);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      if (!done.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function analyze() {
    processed.current = key;
    setFailure("");
    setAnalyzing(true);
    run(async () => {
      try {
        const result = await request("ai", { paths, lang });
        dispatch({ type: "hint", key, hint: result });
      } catch (e) {
        setFailure(e instanceof Error ? e.message : "Tekrar deneyin.");
      } finally {
        setAnalyzing(false);
      }
    });
  }
  useEffect(() => {
    if (
      verified &&
      auto &&
      state.ai &&
      paths.length > 0 &&
      cover &&
      key !== processed.current &&
      !busy &&
      !analyzing
    )
      analyze();
  }, [verified, auto, state.ai, cover, key, busy, analyzing]);
  function photos(next: string[]) {
    if (photoKey(next) !== key) {
      setFailure("");
      processed.current = "";
    }
    dispatch({ type: "cover", media: next });
  }
  function bind(field: keyof Fields) {
    return {
      name: field,
      value: data[field],
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => dispatch({ type: "edit", field, value: e.target.value }),
    };
  }
  function login() {
    open("profile");
  }
  function heading(i: number) {
    return (
      <div className="sectionHeading">
        <span>
          {steps[i].ok ? <Check size={18} /> : String(i + 1).padStart(2, "0")}
        </span>
        <h2>{steps[i].title}</h2>
        {i === 0 && <small>{media.length} / 8</small>}
      </div>
    );
  }
  function jump(id: string) {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!verified) return login();
        if (busy || analyzing || done.current) return;
        if (!cover) {
          jump("photos");
          return notify(tr("En az bir fotoğraf gerekli."));
        }
        if (!details || !priced) {
          jump(details ? "pricing" : "details");
          return notify(
            tr("Alanları kontrol edin. Geçersiz bilgi veya dosya."),
          );
        }
        run(async () => {
          const result = await command(item ? "editListing" : "publish", {
            listing: item?.id,
            ...data,
            details: {
              author: "",
              year: "",
              isbn: "",
              notes: "",
              course: "",
              campus: "",
              ...info,
              points:
                (info.points || [])
                  .map((p) => p.trim())
                  .filter(Boolean).length > 0
                  ? (info.points || []).map((p) => p.trim()).filter(Boolean)
                  : [places[0]],
            },
            product_type: type,
            title: data.title.trim(),
            description: data.description.trim(),
            sale: sale ? data.sale : null,
            rent: rent ? data.rent : null,
            deposit: rent ? deposit.trim() : null,
            media,
          });
          done.current = true;
          location.replace(item ? "/hesabim" : "/urun/" + result.id);
        });
      }}
    >
      <a className="editorBack" href={item ? "/hesabim" : "/"}>
        <ArrowLeft size={15} />
        {tr("Vitrine dön")}
      </a>
      <div className="editorHead">
        <h1>{item ? tr("İlanı düzenle") : tr("Yeni ilan")}</h1>
        <div className="stepMeter">
          {steps.map((s, i) => (
            <button
              key={s.id}
              className={s.ok ? "ready" : ""}
              type="button"
              onClick={() => jump(s.id)}
            >
              <span>{s.ok ? <Check size={14} /> : i + 1}</span>
              {s.title}
            </button>
          ))}
        </div>
      </div>
      <div className="editorGrid">
        <div className="editorMain">
          <section id="photos" className="paper stack">
            {heading(0)}
            {verified ? (
              <>
                {media.length > 0 && (
                  <div className="editorGallery">
                    {media.map((p, index) => (
                      <div key={p}>
                        {p.endsWith(".mp4") ? (
                          <video src={fileUrl(p)} controls />
                        ) : (
                          <img
                            src={fileUrl(p)}
                            alt={tr("İlan fotoğrafı") + " " + (index + 1)}
                          />
                        )}
                        <button
                          className="removeFile"
                          type="button"
                          disabled={busy}
                          aria-label={tr("Kaldır")}
                          title={tr("Kaldır")}
                          onClick={() => photos(media.filter((x) => x !== p))}
                        >
                          <X size={16} />
                        </button>
                        {!p.endsWith(".mp4") &&
                          (index === 0 ? (
                            <span>{tr("Kapak")}</span>
                          ) : (
                            <button
                              className="setCover"
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                photos([p, ...media.filter((x) => x !== p)])
                              }
                            >
                              {tr("Kapak yap")}
                            </button>
                          ))}
                      </div>
                    ))}
                  </div>
                )}
                {media.length < 8 && (
                  <Media
                    bucket="market-media"
                    multiple
                    remaining={8 - media.length}
                    onUpload={(paths) =>
                      photos(
                        [...media, ...paths].sort(
                          (a, b) =>
                            Number(a.endsWith(".mp4")) -
                            Number(b.endsWith(".mp4")),
                        ),
                      )
                    }
                  >
                    {!media.length && (
                      <>
                        <ImageUp size={34} strokeWidth={1.65} />
                        <strong>{tr("Dosyalarını buraya sürükle")}</strong>
                      </>
                    )}
                    <small>JPG · PNG · WebP · MP4</small>
                  </Media>
                )}
                <small>
                  {tr(
                    "En fazla 8 dosya. MP4 videolar en çok 60 saniye ve 20 MB olabilir. İlk fotoğraf kapak olur.",
                  )}
                </small>
              </>
            ) : (
              <div className="uploadZone stack">
                <Images size={36} />
                <strong>
                  {tr("Fotoğraf eklemek için öğrenci hesabınla giriş yap.")}
                </strong>
                <button type="button" className="btn dark" onClick={login}>
                  {state.me ? tr("Hesabım") : tr("Giriş yap")}
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
            <div className="aiBox" aria-busy={analyzing}>
              <div className="aiIntro">
                <Sparkles size={22} />
                <div>
                  <strong>{tr("Yapay zekâ ile doldur")}</strong>
                  <p>
                    {!verified || state.ai
                      ? tr(
                          "Tüm ilan fotoğrafları iki kontrol için Groq’a gönderilir. Videolar gönderilmez.",
                        )
                      : tr("Analiz için sunucuda Groq anahtarı gerekli.")}
                  </p>
                </div>
                {verified && state.ai && (
                  <label className="autoSwitch">
                    <input
                      type="checkbox"
                      aria-label={tr("Otomatik analiz")}
                      checked={auto}
                      disabled={analyzing}
                      onChange={(e) => setAuto(e.target.checked)}
                    />
                    <span />
                  </label>
                )}
              </div>
              {verified && state.ai && (
                <div className="aiCommands">
                  <small>
                    {auto
                      ? tr(
                          "Fotoğraf ekleyince veya kaldırınca analiz yenilenir.",
                        )
                      : tr("Otomatik analiz kapalı")}
                  </small>
                  <button
                    type="button"
                    className="outline"
                    disabled={!paths.length || !cover || busy || analyzing}
                    onClick={() => analyze()}
                  >
                    {analyzing ? (
                      <LoaderCircle className="spin" size={17} />
                    ) : (
                      <ScanLine size={17} />
                    )}{" "}
                    {analyzing ? tr("Analiz ediliyor…") : tr("Ürünü analiz et")}
                  </button>
                </div>
              )}
              {failure && (
                <p className="warning" role="alert">
                  {errorText(failure)}
                </p>
              )}
              {hint && (
                <div className="analysis" role="status">
                  <strong>
                    {tr("Ürün analizi")} · {tr("Fotoğraf sayısı")}{" "}
                    {paths.length}
                  </strong>
                  {hint.review === "phone" ? (
                    <p>
                      {tr(
                        "Telefonun tam modelini cihaz ayarlarından, kılıfsız gövde rengini gün ışığında kontrol et. Fotoğraftan sürüm ve fiyat tahmini yapılmadı.",
                      )}
                    </p>
                  ) : hint.review === "unclear" ? (
                    <p>
                      {tr(
                        "Ürün net seçilemedi. Tek ürünü ve varsa model etiketini gösteren aydınlık bir kapak fotoğrafı dene.",
                      )}
                    </p>
                  ) : (
                    hint.analysis && <p>{hint.analysis}</p>
                  )}
                  {reviewFields.length > 0 && (
                    <div className="reviewFields">
                      {reviewFields.map((k) => (
                        <button
                          type="button"
                          key={k}
                          onClick={(e) => {
                            const input =
                              e.currentTarget.form?.elements.namedItem(k);
                            if (input instanceof HTMLInputElement) {
                              input.focus({ preventScroll: true });
                              input.scrollIntoView({
                                block: "center",
                                behavior: "smooth",
                              });
                            }
                          }}
                        >
                          {data[k] ? (
                            <Check size={15} />
                          ) : (
                            <ScanLine size={15} />
                          )}
                          <span>
                            {tr(attributes[k])} · {data[k] || tr("Kendin gir")}
                          </span>
                          <ChevronRight size={15} />
                        </button>
                      ))}
                    </div>
                  )}
                  {pricesVisible ? (
                    <div className="suggestedPrice">
                      {hint.sale != null && (
                        <span>
                          {tr("Satış")} <b>{money(hint.sale)}</b>
                        </span>
                      )}
                      {hint.rent != null && (
                        <span>
                          {tr("Günlük")} <b>{money(hint.rent)}</b>
                        </span>
                      )}
                    </div>
                  ) : null}
                  {hint.review !== "unclear" && (
                    <small>
                      {tr(
                        "Emin olunmayan alanlar boş bırakıldı. Yayınlamadan önce bilgileri kontrol et.",
                      )}
                    </small>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => dispatch({ type: "hint", key, hint: null })}
                  >
                    <Undo2 size={15} />
                    {tr("Önerileri geri al")}
                  </button>
                </div>
              )}
            </div>
          </section>
          <fieldset id="details" className="paper stack" disabled={!verified}>
            {heading(1)}
            <label>
              {tr("İlan başlığı")}
              <input
                required
                aria-label={tr("İlan başlığı")}
                minLength={3}
                maxLength={100}
                placeholder={tr("Örn. Casio fx-82MS bilimsel hesap makinesi")}
                {...bind("title")}
              />
            </label>
            <div className="fieldGrid">
              <label>
                {tr("Kategori")}
                <select
                  required
                  {...bind("category")}
                  onChange={(e) => {
                    bind("category").onChange(e);
                    setCustom(false);
                    dispatch({
                      type: "edit",
                      field: "product_type",
                      value: "",
                    });
                  }}
                >
                  <option value="">{tr("Seç")}</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {tr(c)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {tr("Alt kategori")}
                <select
                  name="subcategory"
                  disabled={!data.category}
                  value={other ? "other" : type}
                  onChange={(e) => {
                    const value = e.target.value;
                    setCustom(value === "other");
                    dispatch({
                      type: "edit",
                      field: "product_type",
                      value: value === "other" ? "" : value,
                    });
                  }}
                >
                  <option value="">{tr("Seç")}</option>
                  {options.map((v) => (
                    <option key={v} value={v}>
                      {sample(v)}
                    </option>
                  ))}
                  <option value="other">{tr("Diğer")}</option>
                </select>
              </label>
              {(Object.keys(attributes) as (keyof typeof attributes)[])
                .filter((k) => k !== "product_type" || other)
                .map((k) => (
                  <label key={k}>
                    {tr(attributes[k])}
                    <input
                      maxLength={lengths[k]}
                      placeholder={tr("İsteğe bağlı")}
                      {...bind(k)}
                    />
                  </label>
                ))}
            </div>
            <EditorExtras
              book={data.category === "Kitap"}
              info={info}
              set={setInfo}
            />
            <fieldset>
              <legend>{tr("Kozmetik durum")}</legend>
              <div className="choiceGrid">
                {Object.entries(grades)
                  .reverse()
                  .map(([n, s]) => (
                    <label key={n}>
                      <input
                        type="radio"
                        name="condition"
                        value={n}
                        required
                        checked={data.condition === n}
                        onChange={bind("condition").onChange}
                      />
                      <span>{tr(s)}</span>
                    </label>
                  ))}
              </div>
            </fieldset>
            <label>
              <span className="between">
                {tr("Açıklama")}
                <small>{data.description.length} / 2000</small>
              </span>
              <textarea
                aria-label={tr("Açıklama")}
                rows={5}
                required
                minLength={5}
                maxLength={2000}
                placeholder={tr(
                  "Kullanım süresi, varsa kusurlar ve kutuya dahil aksesuarlar…",
                )}
                {...bind("description")}
              />
            </label>
          </fieldset>
          <fieldset id="pricing" className="paper stack" disabled={!verified}>
            {heading(2)}
            <fieldset>
              <legend>{tr("İlan türü")}</legend>
              <div className="choiceGrid">
                {modes.map((v, i) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="mode"
                      checked={mode === i}
                      onChange={() => setMode(i)}
                    />
                    <span>{tr(v)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="fieldGrid">
              {sale && (
                <label>
                  {tr("Satış (₺)")}
                  <input
                    type="number"
                    required
                    min=".01"
                    max="99999999.99"
                    step=".01"
                    placeholder="0,00"
                    {...bind("sale")}
                  />
                </label>
              )}
              {rent && (
                <label>
                  {tr("Günlük (₺)")}
                  <input
                    type="number"
                    required
                    min=".01"
                    max="99999999.99"
                    step=".01"
                    placeholder="0,00"
                    {...bind("rent")}
                  />
                </label>
              )}
            </div>
            {rent && (
              <label>
                {tr("Depozito notu (isteğe bağlı)")}
                <input
                  maxLength={200}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                />
              </label>
            )}
            <small className="inline">
              <ShieldCheck size={18} />
              {tr(
                "Fiyatları ve ürün bilgilerini yayınlamadan önce kontrol et.",
              )}
            </small>
          </fieldset>
        </div>
        <aside className="livePreview paper">
          <h2>
            <Eye size={20} />
            {tr("İlan önizlemesi")}
          </h2>
          <div className="previewPhoto">
            {cover ? (
              <img src={fileUrl(cover)} alt={tr("Kapak")} />
            ) : (
              <CameraSketch />
            )}
            <div className="labels">
              {sale && (
                <span>
                  <Tag size={14} />
                  {tr("Satılık")}
                </span>
              )}
              {rent && (
                <span>
                  <CalendarDays size={14} />
                  {tr("Kiralık")}
                </span>
              )}
            </div>
          </div>
          <div className="previewText">
            {(data.category || data.condition) && (
              <small>
                {[
                  tr(data.category),
                  sample(type),
                  tr(grades[Number(data.condition)] || ""),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            )}
            <h3>{data.title || tr("İlan başlığı")}</h3>
            <div className="price">
              {sale && <b>{data.sale ? money(+data.sale) : "— ₺"}</b>}
              {rent && (
                <b>
                  {data.rent ? money(+data.rent) : "— ₺"}{" "}
                  <small>{tr("/ gün")}</small>
                </b>
              )}
            </div>
            <span className="inline">
              <GraduationCap size={18} />
              {state.me?.university_domain || tr("Üniversite")}
            </span>
            {data.description && <p>{data.description}</p>}
          </div>
          <div className="publishActions">
            {steps.map((step) => (
              <button type="button" key={step.id} onClick={() => jump(step.id)}>
                <i className={step.ok ? "ready" : ""}>
                  {step.ok && <Check size={13} />}
                </i>
                {step.title}
                <ChevronRight size={15} />
              </button>
            ))}
            {verified ? (
              <button
                type="submit"
                className="btn orange"
                disabled={busy || analyzing}
              >
                {item ? tr("Kaydet") : tr("İlanı yayınla")}
                <ArrowRight size={18} />
              </button>
            ) : (
              <button type="button" className="btn orange" onClick={login}>
                {state.me ? tr("Hesabım") : tr("Giriş yap")}
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </aside>
      </div>
    </form>
  );
}
function CameraSketch() {
  return (
    <svg
      className="cameraSketch"
      aria-hidden="true"
      viewBox="0 0 240 164"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        cx="119"
        cy="143"
        rx="79"
        ry="7"
        fill="currentColor"
        opacity=".08"
        stroke="none"
      />
      <g transform="rotate(-9 115 85)">
        <rect
          x="68"
          y="35"
          width="24"
          height="14"
          rx="4"
          fill="var(--accent)"
        />
        <path
          fill="var(--paper)"
          d="M63 45h38l8-15h32l9 15h28q11 0 11 12v63q0 10-11 10H63q-11 0-11-10V57q0-12 11-12Z"
        />
        <path d="M53 66h135v45H53z" fill="var(--accent)" />
        <rect x="155" y="52" width="20" height="8" rx="2" />
        <circle cx="73" cy="82" r="5" fill="var(--paper)" />
        <circle cx="122" cy="87" r="36" fill="var(--paper)" />
        <circle cx="122" cy="87" r="26" fill="currentColor" />
        <path
          d="M109 84a14 14 0 0 1 12-11"
          stroke="var(--paper)"
          strokeWidth="6"
        />
        <circle cx="136" cy="95" r="4" stroke="none" fill="var(--paper)" />
      </g>
      <path
        d="M37 51 24 43m26-6-5-12m-12 46H18M199 111l13 3m-17 9 9 9"
        stroke="var(--accent)"
      />
      <path
        d="M192 9q0 17 16 17-16 0-16 17 0-17-16-17 16 0 16-17Z"
        fill="var(--accent)"
      />
    </svg>
  );
}
