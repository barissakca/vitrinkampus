"use client";
import { useState } from "react";
import { Trash2, Heart, ShoppingCart, ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/Preferences";
import { useCampus, command } from "@/components/context";
import { Calendar } from "@/components/Listing";
import { fileUrl, days, meetingPoints, type Kind } from "@/lib/common";

export default function Basket() {
  const { state, open } = useCampus(),
    { t: tr } = useLanguage();
  if (!state.me || state.me.suspended || state.me.status !== "verified")
    return (
      <div className="empty">
        <h1>{tr("Sepetim")}</h1>
        <button className="btn orange" onClick={() => open("profile")}>
          {state.me ? tr("Hesabım") : tr("Giriş yap")}
        </button>
      </div>
    );
  return <Selection key={state.me.id} />;
}

function Selection() {
  const { state, run, refresh, busy, favorite } = useCampus(),
    { t: tr, money, date } = useLanguage();
  const key = "basket-" + state.me!.id;
  const items = state.cart.map((id) => ({
    id,
    item: state.items.find((x) => x.active && x.id === id),
  }));
  const [choice, setChoice] = useState<Record<string, Kind | null>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) || "{}") || {};
    } catch {
      return {};
    }
  });
  function select(id: string, kind: Kind | null | undefined) {
    const next = { ...choice };
    if (kind === undefined) delete next[id];
    else next[id] = kind;
    setChoice(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  type Delivery = { starts: string; ends: string; place: string; note: string };
  const [details, setDetails] = useState<Record<string, Delivery>>({});
  const [method, setMethod] = useState("card"),
    [payment, setPayment] = useState("");
  const [receipt, setReceipt] = useState<{
    payment: string;
    total: number;
    orders: string[];
  } | null>(null);
  const rows = items.map(({ id, item }) => {
    const kind: Kind | null =
      !item || choice[id] === null
        ? null
        : choice[id] === "rent" && item.rent
          ? "rent"
          : item.sale
            ? "sale"
            : "rent";
    const delivery = details[id] ?? {
      starts: "",
      ends: "",
      place: meetingPoints(item)[0],
      note: "",
    };
    const update = (changes: Partial<Delivery>) =>
      setDetails((prev) => ({ ...prev, [id]: { ...delivery, ...changes } }));
    const count = kind === "rent" ? days(delivery.starts, delivery.ends) : 1;
    const cents =
      kind && item ? Math.round(Number(item[kind]) * 100) * count : 0;
    return { id, item, kind, delivery, update, count, cents };
  });
  const selected = rows.filter((x) => x.kind);
  const ready = selected.length > 0 && selected.every((x) => x.cents > 0);
  const total = selected.reduce((sum, x) => sum + x.cents, 0) / 100;
  function pay() {
    if (!ready || busy) return;
    if (!payment) {
      setPayment(crypto.randomUUID());
      window.scrollTo(0, 0);
      return;
    }
    run(async () => {
      const result = await command("payBasket", {
        payment,
        method,
        items: selected.map(({ id, kind, delivery, cents }) => ({
          listing: id,
          kind,
          cents,
          place: delivery.place,
          note: delivery.note,
          ...(kind === "rent"
            ? { starts: delivery.starts, ends: delivery.ends }
            : {}),
        })),
      }).catch(async (e) => {
        setPayment("");
        await refresh();
        throw e;
      });
      setReceipt(result);
      window.scrollTo(0, 0);
      await refresh();
    });
  }
  if (receipt)
    return (
      <section className="basket basketEmpty">
        <ShoppingCart size={40} />
        <h1>{tr("Ödeme tamamlandı")}</h1>
        <strong>
          {money(receipt.total)} · {tr("Seçili ürün")} {receipt.orders.length}
        </strong>
        <small>
          {tr("Toplu ödeme")} · {receipt.payment.slice(0, 8).toUpperCase()} ·{" "}
          {tr("(simülasyon)")}
        </small>
        <a className="btn orange" href="/hesabim?siparisler=1">
          {tr("Siparişlerim")}
        </a>
        {state.cart.length > 0 && <a href="/sepetim">{tr("Sepete git")}</a>}
      </section>
    );
  return (
    <section className="basket">
      <div className="between">
        <h1>
          {payment ? tr("Ödemeyi onayla") : tr("Sepetim")}{" "}
          <small>({payment ? selected.length : rows.length})</small>
        </h1>
        <a href="/favorilerim" className="outline">
          <Heart size={17} />
          {tr("Favorilerim")}
        </a>
      </div>
      {!rows.length ? (
        <div className="basketEmpty">
          <ShoppingCart size={44} />
          <p>
            {tr("Sepetin boş. Bir ürünün sayfasından sepete ekleyebilirsin.")}
          </p>
          <a className="btn dark" href="/">
            {tr("Vitrine dön")}
          </a>
        </div>
      ) : (
        <div className="basketLayout">
          <div>
            {(payment ? selected : rows).map(
              ({ id, item, kind, delivery, update, cents, count }) => (
                <section className="basketItem" key={id}>
                  <article>
                    {item ? (
                      <>
                        <input
                          type="checkbox"
                          disabled={!!payment}
                          aria-label={item.title}
                          checked={!!kind}
                          onChange={(e) =>
                            select(id, e.target.checked ? undefined : null)
                          }
                        />
                        <a href={"/urun/" + id}>
                          <img src={fileUrl(item.media[0])} alt="" />
                        </a>
                        <div>
                          <a href={"/satici/" + item.owner}>{item.name}</a>
                          <h2>
                            <a href={"/urun/" + id}>{item.title}</a>
                          </h2>
                          <div className="basketModes">
                            {(["sale", "rent"] as const).map(
                              (k) =>
                                item[k] && (
                                  <button
                                    key={k}
                                    disabled={!!payment}
                                    hidden={!!payment && kind !== k}
                                    data-kind={k}
                                    aria-pressed={kind === k}
                                    onClick={() => select(id, k)}
                                  >
                                    {k === "sale"
                                      ? tr("Satın al ·")
                                      : tr("Kirala ·")}{" "}
                                    {money(item[k]!)}{" "}
                                    {k === "rent" && tr("/ gün")}
                                  </button>
                                ),
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span>{tr("İlan artık yayında değil")}</span>
                    )}
                    {!payment && (
                      <div className="basketTools">
                        {item && (
                          <button
                            aria-label={
                              state.favorites.includes(id)
                                ? tr("Favorilerden çıkar")
                                : tr("Favorilere ekle")
                            }
                            onClick={() => favorite(item)}
                          >
                            <Heart
                              size={18}
                              fill={
                                state.favorites.includes(id)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>
                        )}
                        <button
                          disabled={busy}
                          aria-label={tr("Sepetten çıkar")}
                          onClick={() =>
                            run(async () => {
                              await command("cart", {
                                listing: id,
                                remove: true,
                              });
                              select(id, undefined);
                              await refresh();
                            })
                          }
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    )}
                  </article>
                  {item && kind && (
                    <div className="delivery">
                      {payment ? (
                        <p>
                          {tr(delivery.place)} {delivery.note}
                        </p>
                      ) : (
                        <>
                          <label>
                            {tr("Buluşma noktası")}
                            <select
                              value={delivery.place}
                              onChange={(e) =>
                                update({ place: e.target.value })
                              }
                            >
                              {meetingPoints(item).map((place) => (
                                <option key={place} value={place}>
                                  {tr(place)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            {tr("Konum ve saat notu")}
                            <input
                              maxLength={250}
                              value={delivery.note}
                              onChange={(e) => update({ note: e.target.value })}
                            />
                          </label>
                        </>
                      )}
                      {kind === "rent" && (
                        <div className="rentDates">
                          {payment ? (
                            <p>
                              {date(delivery.starts)} – {date(delivery.ends)}
                            </p>
                          ) : (
                            <details open={!count}>
                              <summary>
                                {tr("Kiralama takvimi")}{" "}
                                {count > 0
                                  ? " · " +
                                    date(delivery.starts) +
                                    " – " +
                                    date(delivery.ends)
                                  : ""}
                              </summary>
                              <Calendar
                                a={delivery.starts}
                                b={delivery.ends}
                                change={(starts, ends) =>
                                  update({ starts, ends })
                                }
                                locked={state.busy.filter(
                                  (x) => x.listing === id,
                                )}
                              />
                            </details>
                          )}
                          {count > 0 && (
                            <b>
                              {count} {tr("gün ×")} {money(item.rent!)} ={" "}
                              {money(cents / 100)}
                            </b>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              ),
            )}
          </div>
          <aside>
            <h2>{tr("Sipariş özeti")}</h2>
            <p>
              {tr("Seçili ürün")} <b>{selected.length}</b>
            </p>
            {selected.map((x) => (
              <p key={x.id}>
                <span>{x.item?.title}</span>
                <b>{x.cents ? money(x.cents / 100) : "—"}</b>
              </p>
            ))}
            {payment ? (
              <strong>
                {method === "card"
                  ? tr("Örnek banka kartı · •••• 4242")
                  : tr("Kampüs içi teslimat · Havale onayı")}
              </strong>
            ) : (
              <label>
                {tr("Ödeme yöntemi")}
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="card">{tr("Kart")}</option>
                  <option value="transfer">{tr("Havale")}</option>
                </select>
              </label>
            )}
            <p className="grandTotal">
              {tr("Toplam")} <b>{ready ? money(total) : "—"}</b>
            </p>
            {!ready && selected.length > 0 && (
              <small>{tr("Her kiralık ürün için tarih seç.")}</small>
            )}
            <button
              className="btn orange"
              disabled={!ready || busy}
              onClick={pay}
            >
              {payment ? tr("Ödemeyi tamamla") : tr("Ödemeye geç")}
              <ArrowRight size={18} />
            </button>
            {payment && (
              <button
                className="outline"
                disabled={busy}
                onClick={() => setPayment("")}
              >
                {tr("Sepete git")}
              </button>
            )}
            <small>
              {tr(
                "Simülasyon · Gerçek kart bilgisi veya para transferi gerekmez. Onaylanan tutar teslim sonrası alıcı onayına kadar havuzda tutulur.",
              )}
            </small>
          </aside>
        </div>
      )}
    </section>
  );
}
