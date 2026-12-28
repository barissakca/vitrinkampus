"use client";
import { useState, useMemo } from "react";
import {
  Bell,
  BellOff,
  Bookmark,
  Flag,
  MapPin,
  Trash2,
  BookOpen,
} from "lucide-react";
import {
  type Listing,
  type Details,
  places,
  meetingPoints,
  days,
  today,
} from "@/lib/common";
import {
  books,
  bookKeys,
  notes,
  notices,
  validDates,
  type Filters,
} from "@/lib/discovery";
import {
  universities,
  universityText,
  campus,
  rootDomain,
  norm,
} from "@/lib/universities";
import { useCampus, values, command } from "./context";
import { useLanguage } from "@/i18n/Preferences";

export function DiscoveryFilters({
  f,
  set,
  scope,
  mode,
  category,
  scoped,
  seller,
}: {
  f: Filters;
  set: (v: Filters) => void;
  scope: Listing[];
  mode: number;
  category: string;
  scoped: boolean;
  seller: boolean;
}) {
  const [q, search] = useState("");
  const { t } = useLanguage();
  const domains = scope.map((x) => rootDomain(x.domain)).join(",");
  const options = useMemo(
    () =>
      Array.from(
        new Set([
          ...(!scoped ? Object.keys(universities) : []),
          ...domains.split(",").filter(Boolean),
        ]),
      ).sort((a, b) => campus(a).localeCompare(campus(b), "tr")),
    [domains, scoped],
  );
  const shown = options.filter(
    (d) => d === rootDomain(f.domain) || universityText(d).includes(norm(q)),
  );
  const local = scope.filter(
    (x) => !f.domain || rootDomain(x.domain) === rootDomain(f.domain),
  );
  const locations = Array.from(
    new Set(local.map((x) => x.details?.campus).filter(Boolean) as string[]),
  ).sort();
  const points = places.filter(
    (p) => !scoped || local.some((x) => meetingPoints(x).includes(p)),
  );
  return (
    <>
      {mode === 2 && (
        <div className="vkInset stack">
          <label>
            Başlangıç tarihi
            <input
              required={!!f.end}
              type="date"
              min={today()}
              value={f.start}
              onChange={(e) =>
                set({
                  ...f,
                  start: e.target.value,
                  end: f.end < e.target.value ? "" : f.end,
                })
              }
            />
          </label>
          <label>
            Bitiş tarihi
            <input
              required={!!f.start}
              type="date"
              min={f.start || today()}
              value={f.end}
              onChange={(e) => set({ ...f, end: e.target.value })}
            />
          </label>
          {(f.start || f.end) && (
            <small>
              {validDates(f.start, f.end)
                ? days(f.start, f.end) + " gün · Dolu ürünler gizlendi"
                : "Bugünden itibaren en fazla 366 günlük bir aralık seç."}
            </small>
          )}
        </div>
      )}
      {!seller && (
        <div className="vkUni">
          <label>
            {t("Üniversite")}
            <input
              type="search"
              aria-label="Üniversite ara"
              placeholder="Üniversite ara · İTÜ, ODTÜ…"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label={t("Üniversite")}
            value={rootDomain(f.domain)}
            onChange={(e) => {
              set({ ...f, domain: e.target.value, campus: "", point: "" });
              search("");
            }}
          >
            <option value="">
              {t("Tümü")} ({shown.length})
            </option>
            {shown.map((d) => (
              <option key={d} value={d}>
                {campus(d)}
              </option>
            ))}
          </select>
          {q && (
            <div className="vkMatches">
              {shown
                .filter((d) => universityText(d).includes(norm(q)))
                .slice(0, 5)
                .map((d) => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => {
                      set({ ...f, domain: d, campus: "", point: "" });
                      search("");
                    }}
                  >
                    {campus(d)}
                  </button>
                ))}
              {!shown.length && <small>Üniversite bulunamadı.</small>}
            </div>
          )}
        </div>
      )}
      {(!!locations.length || !!f.campus || !scoped) && (
        <label>
          Yerleşke
          <select
            value={f.campus}
            onChange={(e) => set({ ...f, campus: e.target.value })}
          >
            <option value="">
              {locations.length ? t("Tümü") : "Yerleşke belirtilmemiş"}
            </option>
            {Array.from(new Set([...locations, f.campus]))
              .filter(Boolean)
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
        </label>
      )}
      <label>
        Teslim noktası
        <select
          value={f.point}
          onChange={(e) => set({ ...f, point: e.target.value })}
        >
          <option value="">{t("Tümü")}</option>
          {points.map((p) => (
            <option value={p} key={p}>
              {t(p)}
            </option>
          ))}
        </select>
      </label>
      {category === "Kitap" && (
        <div className="vkInset stack">
          <b>Kitap bilgileri</b>
          {bookKeys.map((k) => (
            <label key={k}>
              {books[k]}
              {k === "notes" ? (
                <select
                  value={f.notes}
                  onChange={(e) => set({ ...f, notes: e.target.value })}
                >
                  <option value="">{t("Tümü")}</option>
                  {notes.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              ) : (
                <input
                  value={f[k]}
                  maxLength={90}
                  onChange={(e) => set({ ...f, [k]: e.target.value })}
                />
              )}
            </label>
          ))}
        </div>
      )}
    </>
  );
}
export function EditorExtras({
  book,
  info,
  set,
}: {
  book: boolean;
  info: Details;
  set: (v: Details) => void;
}) {
  const { state } = useCampus();
  const points = info.points ?? [];
  const examples = Array.from(
    new Set(
      state.items
        .filter(
          (x) =>
            rootDomain(x.domain) ===
            rootDomain(state.me?.university_domain || ""),
        )
        .map((x) => x.details?.campus)
        .filter(Boolean),
    ),
  );
  return (
    <>
      {book && (
        <fieldset className="vkInset">
          <legend>
            <BookOpen size={17} /> Ders kitabı bilgileri
          </legend>
          <div className="fieldGrid">
            {bookKeys.map((k) => (
              <label key={k}>
                {books[k]}
                {k === "notes" ? (
                  <select
                    value={info.notes || ""}
                    onChange={(e) => set({ ...info, notes: e.target.value })}
                  >
                    <option value="">Belirtilmedi</option>
                    {notes.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={info[k] || ""}
                    placeholder={
                      {
                        author: "Yazar adı",
                        course: "Örn. MAT101",
                        year: "Örn. 2025",
                        isbn: "10 veya 13 hane",
                      }[k]
                    }
                    pattern={
                      k === "isbn"
                        ? "(?:[0-9]{9}[0-9X]|[0-9]{13})"
                        : k === "year"
                          ? "[12][0-9]{3}"
                          : undefined
                    }
                    maxLength={{ author: 90, course: 30, year: 4, isbn: 17 }[k]}
                    onChange={(e) =>
                      set({
                        ...info,
                        [k]:
                          k === "isbn"
                            ? e.target.value.toUpperCase().replace(/[ -]/g, "")
                            : e.target.value,
                      })
                    }
                  />
                )}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset className="vkInset stack">
        <legend>
          <MapPin size={17} /> Kampüste teslim
        </legend>
        <label>
          Yerleşke
          <input
            placeholder="Örn. Ayazağa"
            list="vkCampuses"
            maxLength={65}
            value={info.campus || ""}
            onChange={(e) => set({ ...info, campus: e.target.value })}
          />
        </label>
        <datalist id="vkCampuses">
          {examples.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </datalist>
        <label>
          Teslimat noktası
          <input
            placeholder="Örn. Mühendislik Fakültesi Önü veya aşağıdan seç"
            maxLength={80}
            value={points[0] || ""}
            onChange={(e) =>
              set({
                ...info,
                points: e.target.value ? [e.target.value] : [],
              })
            }
          />
        </label>
        <small>
          Ev adresi paylaşma. Teslimat noktasını kendin yazabilir veya aşağıdan
          hızlıca seçebilirsin.
        </small>
        <div className="vkPoints">
          {places.map((p) => {
            const active = (points[0] || "").trim() === p;
            return (
              <button
                type="button"
                key={p}
                aria-pressed={active}
                onClick={() =>
                  set({
                    ...info,
                    points: [p],
                  })
                }
              >
                {active ? "✓ " : ""}
                {p}
              </button>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
export function Report() {
  const { view, run, close, refresh, notify } = useCampus();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const d = values(e.currentTarget);
        run(async () => {
          await command("reportListing", { ...d, listing: view!.item!.id });
          await refresh();
          close();
          notify("Bildirimin incelemeye alındı.");
        });
      }}
    >
      <h2>İlanı bildir</h2>
      <p>{view?.item?.title}</p>
      <label>
        Bildirim nedeni
        <select name="reason">
          {[
            "Yanıltıcı bilgi",
            "Yanlış kategori",
            "Şüpheli ödeme talebi",
            "Uygunsuz içerik",
            "Diğer",
          ].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label>
        Açıklama
        <textarea
          name="note"
          maxLength={500}
          placeholder="İncelememize yardımcı olacak ayrıntılar…"
        />
      </label>
      <button className="btn orange">Bildirimi gönder</button>
    </form>
  );
}
export function ExtraInfo({ item }: { item: Listing }) {
  const { state, open } = useCampus(),
    d = item.details;
  return (
    <section className="paper stack vkInfo">
      <b>
        <MapPin size={17} /> {campus(item.domain)}{" "}
        {d?.campus && " · " + d.campus}
      </b>
      <p>{meetingPoints(item).join(" · ")}</p>
      {item.category === "Kitap" &&
        bookKeys.map(
          (k) =>
            d?.[k] && (
              <div key={k}>
                <b>{books[k]}</b> · {d[k]}
              </div>
            ),
        )}
      {state.me?.id !== item.owner && (
        <button
          className="vkLink"
          disabled={state.reported?.includes(item.id)}
          onClick={() =>
            open(state.me?.status === "verified" ? "report" : "profile", {
              item,
            })
          }
        >
          <Flag size={15} />
          {state.reported?.includes(item.id)
            ? "İncelemeye bildirildi"
            : "İlanı bildir"}
        </button>
      )}
    </section>
  );
}
export function Watch({ item }: { item: Listing }) {
  const { state, run, refresh, notify } = useCampus(),
    muted = state.watches?.[item.id]?.muted;
  return (
    <button
      className="vkLink"
      onClick={() =>
        run(async () => {
          await command("watch", { listing: item.id, muted: !muted });
          await refresh();
          notify(muted ? "Fiyat takibi açıldı." : "Fiyat takibi kapatıldı.");
        })
      }
    >
      {muted ? <BellOff size={15} /> : <Bell size={15} />}Fiyat takibi{" "}
      {muted ? "kapalı" : "açık"}
    </button>
  );
}
export function SaveSearch({ filters }: { filters: Record<string, string> }) {
  const { run, refresh, close, notify } = useCampus();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const { label } = values(e.currentTarget);
        run(async () => {
          await command("saveSearch", { label, filters });
          await refresh();
          close();
          notify("Arama kaydedildi. Yeni ilanları bildirimlerde göreceksin.");
        });
      }}
    >
      <h2>Aramayı kaydet</h2>
      <p>
        {Object.entries(filters)
          .filter(([k, v]) => v && k !== "mode")
          .map(([k, v]) =>
            k === "domain"
              ? campus(v)
              : k === "max"
                ? "En çok " + v + " ₺"
                : k === "min"
                  ? "En az " + v + " ₺"
                  : v,
          )
          .join(" · ")}{" "}
        · {["Tümü", "Satılık", "Kiralık"][+filters.mode]}
      </p>
      <label>
        Arama adı
        <input
          required
          minLength={2}
          maxLength={50}
          name="label"
          placeholder="Örn. Kampüste bisiklet"
        />
      </label>
      <small>Eşleşen yeni ilanları site içi bildirimlerde gör.</small>
      <button className="btn orange">
        <Bookmark size={16} />
        Kaydet
      </button>
    </form>
  );
}
export function Alerts() {
  const { state, run, refresh } = useCampus(),
    { money } = useLanguage(),
    list = notices(state, money);
  const unread = list.filter((n) => !n.read);
  return (
    <div className="stack">
      <h2>Bildirimler</h2>
      {!!unread.length && (
        <button
          className="vkLink"
          onClick={() =>
            run(async () => {
              for (let i = 0; i < unread.length; i += 200)
                await command("readNotices", {
                  tokens: unread.slice(i, i + 200).map((x) => x.token),
                });
              await refresh();
            })
          }
        >
          Tümünü okundu işaretle ({unread.length})
        </button>
      )}
      {!list.length && (
        <p>
          Yeni eşleşmeler, fiyat düşüşleri ve ilan önerileri burada görünecek.
        </p>
      )}
      {list.map((n) => (
        <a
          className={n.read ? "vkLine" : "vkLine vkInset"}
          key={n.token}
          href={"/urun/" + n.id}
          onClick={(e) => {
            if (n.read || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            run(async () => {
              await command("readNotices", { tokens: [n.token] });
              location.assign("/urun/" + n.id);
            });
          }}
        >
          <small>{n.reason}</small>
          <br />
          {n.title}
        </a>
      ))}
      <h3>Kayıtlı aramalarım</h3>
      {!state.searches?.length && (
        <p>Vitrinde filtre uygula ve “Aramayı kaydet” seçeneğini kullan.</p>
      )}
      {state.searches?.map((s) => (
        <div className="between vkLine" key={s.id}>
          <a href={"/?" + new URLSearchParams(s.filters)}>{s.label}</a>
          <button
            aria-label={s.label + " aramasını sil"}
            onClick={() =>
              run(async () => {
                await command("forgetSearch", { id: s.id });
                await refresh();
              })
            }
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}
