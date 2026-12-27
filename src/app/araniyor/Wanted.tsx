"use client";
import { useState } from "react";
import { MapPin, ArrowLeft, Plus, Send, ClipboardList } from "lucide-react";
import { categories } from "@/lib/common";
import { campus, norm, rootDomain } from "@/lib/universities";
import { useLanguage } from "@/i18n/Preferences";
import { useCampus, command, values } from "@/components/context";

export default function Wanted() {
  const { state, run, open, refresh, notify, busy } = useCampus(),
    { money, date } = useLanguage();
  const [q, search] = useState(""),
    [mine, showMine] = useState(false),
    [local, onlyLocal] = useState(false),
    [category, select] = useState(""),
    [create, toggle] = useState(false);
  const me = state.me;
  if (!me || me.suspended || me.status !== "verified")
    return (
      <div className="empty">
        <ClipboardList />
        <h2>Aranıyor panosu</h2>
        <p>
          İhtiyaçlarını paylaşmak ve öneri göndermek için doğrulanmış hesabınla
          giriş yap.
        </p>
        <button className="btn orange" onClick={() => open("profile")}>
          Hesabıma git
        </button>
      </div>
    );
  const rows = (state.wanted || []).filter(
    (w) =>
      (!mine || w.member === me.id) &&
      (!local || rootDomain(w.domain) === rootDomain(me.university_domain)) &&
      (!category || category === w.category) &&
      norm(
        [w.title, w.body, w.course, w.campus, campus(w.domain)].join(" "),
      ).includes(norm(q)),
  );
  return (
    <section className="vkBoard stack">
      <a className="vkLink" href="/">
        <ArrowLeft size={16} />
        Vitrine dön
      </a>
      <div className="vkBoardHead">
        <div>
          <h1>Aranıyor</h1>
          <p>Bulamadığın ürünü yaz, kampüsten ilan önerileri gelsin.</p>
        </div>
        <button className="btn orange" onClick={() => toggle(!create)}>
          {create ? (
            "Vazgeç"
          ) : (
            <>
              <Plus size={18} />
              Talep oluştur
            </>
          )}
        </button>
      </div>
      {create && (
        <form
          className="paper stack"
          onSubmit={(e) => {
            e.preventDefault();
            const d = values(e.currentTarget);
            run(async () => {
              await command("want", d);
              await refresh();
              toggle(false);
              showMine(true);
              select("");
              search("");
              notify("Talebin yayımlandı.");
            });
          }}
        >
          <h2>Ne arıyorsun?</h2>
          <div className="vkPair">
            <label>
              Başlık
              <input
                name="title"
                minLength={4}
                maxLength={90}
                required
                placeholder="Örn. Thomas Kalkülüs 14. baskı"
              />
            </label>
            <label>
              Kategori
              <select name="category" required defaultValue={category}>
                <option value="">Seç</option>
                {categories.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Yerleşke
              <input
                name="campus"
                required
                minLength={2}
                maxLength={65}
                placeholder="Örn. Ayazağa"
              />
            </label>
            <label>
              En yüksek bütçe (₺)
              <input
                name="budget"
                type="number"
                min="0.01"
                step="0.01"
                max="99999999"
                required
              />
            </label>
            <label>
              Ders kodu (isteğe bağlı)
              <input name="course" maxLength={30} placeholder="MAT101" />
            </label>
          </div>
          <label>
            Detaylar
            <textarea
              name="body"
              maxLength={500}
              placeholder="Beden, baskı veya kiralama süresi gibi bilgileri yaz. Kişisel iletişim bilgilerini paylaşma."
            />
          </label>
          <small>
            {campus(me.university_domain)} · Aynı anda en fazla 5 açık talep
          </small>
          <button disabled={busy} className="btn orange">
            Talebi yayımla
          </button>
        </form>
      )}
      <div className="vkPair">
        <label>
          Panoda ara
          <input
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder="Ürün, ders kodu, üniversite veya yerleşke"
          />
        </label>
        <label>
          Kategori
          <select value={category} onChange={(e) => select(e.target.value)}>
            <option value="">Tüm kategoriler</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="vkPoints">
        <button aria-pressed={mine} onClick={() => showMine(!mine)}>
          Taleplerim
        </button>
        <button aria-pressed={local} onClick={() => onlyLocal(!local)}>
          Üniversitem
        </button>
        <small>{rows.length} açık talep</small>
      </div>
      {!rows.length && (
        <div className="empty">
          <ClipboardList />
          <h3>Bu seçimde açık talep yok.</h3>
          <p>Aradığın ürünü panoya ilk sen ekleyebilirsin.</p>
        </div>
      )}
      <div className="vkPair">
        {rows.map((w) => {
          const own = w.member === me.id;
          const available = state.items.filter(
            (x) =>
              x.active &&
              x.owner === me.id &&
              x.category === w.category &&
              !w.suggestions.includes(x.id),
          );
          return (
            <article className="paper stack" key={w.id}>
              <small>
                {w.category} · {date(w.created_at.slice(0, 10))} · {w.name}
              </small>
              <h2>{w.title}</h2>
              <b className="vkTotal">
                En çok {money(w.budget)} {w.course && " · " + w.course}
              </b>
              <p>
                <MapPin size={15} /> {campus(w.domain)} · {w.campus}
              </p>
              {w.body && <p>{w.body}</p>}
              {w.suggestions.map((id) => (
                <a className="vkInset" href={"/urun/" + id} key={id}>
                  {own ? "Önerilen" : "Önerdin"} ·{" "}
                  {state.items.find((x) => x.id === id)?.title} ↗
                </a>
              ))}
              {!own &&
                (available.length && w.suggestions.length < 3 ? (
                  <form
                    className="stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const d = values(e.currentTarget);
                      run(async () => {
                        await command("suggest", { id: w.id, ...d });
                        await refresh();
                        notify("İlanın önerildi.");
                      });
                    }}
                  >
                    <select
                      name="listing"
                      required
                      aria-label="İlan seç"
                      defaultValue=""
                    >
                      <option value="">Kendi ilanlarından seç</option>
                      {available.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                    </select>
                    <button disabled={busy} className="outline">
                      <Send size={16} /> İlanımı öner
                    </button>
                  </form>
                ) : (
                  !w.suggestions.length && (
                    <a className="vkLink" href="/ilan-ver">
                      Bu kategoride ilan ver →
                    </a>
                  )
                ))}
              {(own || me.admin) && (
                <button
                  className="outline"
                  onClick={() => {
                    if (confirm("Talep panodan kaldırılsın mı?"))
                      run(async () => {
                        await command("closeWant", { id: w.id });
                        await refresh();
                      });
                  }}
                >
                  Talebi kapat
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
