import { validDates } from "@/lib/discovery";
import { useState } from "react";
import { useLanguage } from "@/i18n/Preferences";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Heart,
  MapPin,
} from "lucide-react";
import {
  fileUrl,
  days,
  today,
  meetingPoints,
  type Busy,
  type Order,
  grade,
  type Listing,
} from "@/lib/common";
import { useCampus, command, values } from "./context";
import { Avatar, CartButton } from "./Shop";

function Asset({ path }: { path: string }) {
  const { t: tr } = useLanguage();

  return path.endsWith(".mp4") ? (
    <video src={fileUrl(path)} controls playsInline />
  ) : (
    <img src={fileUrl(path)} alt={tr("İlan fotoğrafı")} />
  );
}
export function Detail({ product }: { product?: Listing }) {
  const { t: tr, money } = useLanguage();

  const { view, state, open, run, close, refresh, favorite } = useCampus(),
    item = product || view!.item!,
    [index, setIndex] = useState(0);
  const mine = item.owner === state.me?.id;
  return (
    <div className="detail">
      <div>
        <div className="gallery">
          <Asset path={item.media[index]} />
        </div>
        {item.media.length > 1 && (
          <div className="thumbs">
            {item.media.map((p, i) => (
              <button key={p} onClick={() => setIndex(i)}>
                {p.endsWith(".mp4") ? tr("Video") : <Asset path={p} />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="stack">
        <small>
          {tr(item.category)} · {tr(grade(item.condition))}
        </small>
        <h1>{item.title}</h1>
        {item.deposit && (
          <p>
            {tr("Depozito ·")} {item.deposit}
          </p>
        )}
        <a className="sellerMini" href={"/satici/" + item.owner}>
          <Avatar
            name={item.name}
            path={state.sellers.find((x) => x.id === item.owner)?.avatar}
          />
          <div>
            <b>{item.name} ↗</b>
            <small>
              {item.domain} {tr("· Güven")} {item.trust}/100
            </small>
          </div>
        </a>
        {item.sold ? (
          <b>{tr("Satıldı")}</b>
        ) : mine ? (
          <button
            className="outline"
            onClick={() => {
              if (confirm(tr("İlan yayından kaldırılsın mı?")))
                run(async () => {
                  await command("archive", { listing: item.id });
                  await refresh();
                  close();
                });
            }}
          >
            {tr("Yayından kaldır")}
          </button>
        ) : (
          <>
            {item.sale && (
              <button
                className="btn orange"
                onClick={() => open("checkout", { item, kind: "sale" })}
              >
                {tr("Satın al ·")} {money(item.sale)}
              </button>
            )}
            {item.rent && (
              <button
                className="btn dark"
                onClick={() => open("checkout", { item, kind: "rent" })}
              >
                {tr("Kirala ·")} {money(item.rent)} {tr("/ gün")}
              </button>
            )}
            <a className="outline" href={"/mesajlar?ilan=" + item.id}>
              <MessageCircle size={18} />
              {tr("Mesaj gönder veya teklif ver")}
            </a>
            <CartButton item={item} />
            <button className="inline" onClick={() => favorite(item)}>
              <Heart size={18} />
              {state.favorites.includes(item.id)
                ? tr("Favorilerden çıkar")
                : tr("Favorilere ekle")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
export function Calendar({
  locked,
  a,
  b,
  change,
}: {
  locked: Busy[];
  a: string;
  b: string;
  change: (a: string, b: string) => void;
}) {
  const { t: tr, locale, date } = useLanguage();

  const now = new Date(today());
  const [offset, setOffset] = useState(() => {
      if (!a) return 0;
      const initial = new Date(a);
      return Math.max(
        0,
        (initial.getUTCFullYear() - now.getUTCFullYear()) * 12 +
          initial.getUTCMonth() -
          now.getUTCMonth(),
      );
    }),
    month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1),
    );
  const count = new Date(
    Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const skip = (month.getUTCDay() + 6) % 7;
  return (
    <div className="calendar">
      <div className="between">
        <button
          type="button"
          aria-label={tr("Önceki ay")}
          disabled={!offset}
          onClick={() => setOffset(offset - 1)}
        >
          <ChevronLeft />
        </button>
        <strong>
          {month.toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
        <button
          type="button"
          aria-label={tr("Sonraki ay")}
          onClick={() => setOffset(offset + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="dates">
        {tr("Pt Sa Ça Pe Cu Ct Pa")
          .split(" ")
          .map((v) => (
            <strong key={v}>{v}</strong>
          ))}
        {Array.from({ length: skip }, (_, i) => (
          <span key={"skip" + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const day =
            month.toISOString().slice(0, 8) + String(i + 1).padStart(2, "0");
          const taken = locked.some((x) => day >= x.starts && day <= x.ends);
          const blocked =
            a &&
            !b &&
            day >= a &&
            (days(a, day) > 366 ||
              locked.some((x) => x.starts <= day && x.ends >= a));
          return (
            <button
              type="button"
              key={day}
              aria-label={day}
              disabled={day < today() || taken || !!blocked}
              className={
                taken ? "taken" : day >= a && day <= (b || a) ? "selected" : ""
              }
              onClick={() =>
                !a || b || day < a ? change(day, "") : change(a, day)
              }
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <small>
        {!a
          ? tr("Başlangıç gününü seç.")
          : !b
            ? tr("Bitişi seç. Tek gün için aynı güne dokun.")
            : date(a) + " – " + date(b)}{" "}
        {tr("Dolu günler çizilidir.")}
      </small>
    </div>
  );
}
export function Checkout() {
  const { t: tr, money } = useLanguage();

  const { view, state, run, refresh, open } = useCampus(),
    item = view!.item!,
    kind = view!.kind!,
    rent = kind === "rent";
  const params = new URLSearchParams(location.search);
  const start = params.get("start") || "",
    end = params.get("end") || "";
  const available =
    rent &&
    validDates(start, end) &&
    !state.busy.some(
      (b) => b.listing === item.id && b.starts <= end && b.ends >= start,
    );
  const [a, setA] = useState(available ? start : ""),
    [b, setB] = useState(available ? end : ""),
    [order, setOrder] = useState<Order>();
  const price = view!.offer?.price || item[kind]!,
    n = rent ? days(a, b) : 1;
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const d = values(e.currentTarget);
        run(async () => {
          if (!order) {
            const created = await command("checkout", {
              listing: item.id,
              kind,
              offer: view!.offer?.id,
              starts: a,
              ends: b,
              ...d,
            });
            await refresh();
            setOrder(created);
          } else {
            await command("pay", { id: order.id });
            await refresh();
            location.assign(
              location.pathname === "/sepetim" &&
                state.cart.some((id) => id !== item.id)
                ? "/sepetim"
                : "/hesabim?siparisler=1",
            );
          }
        });
      }}
    >
      <h2>
        {order
          ? tr("Ödemeyi onayla")
          : rent
            ? tr("Kiralama takvimi")
            : tr("Satın al")}
      </h2>
      <strong>{item.title}</strong>
      {!order ? (
        <>
          {rent && (
            <Calendar
              locked={state.busy.filter((x) => x.listing === item.id)}
              a={a}
              b={b}
              change={(x, y) => {
                setA(x);
                setB(y);
              }}
            />
          )}
          <label>
            {tr("Buluşma noktası")}
            <select name="place">
              {meetingPoints(item).map((p) => (
                <option key={p} value={p}>
                  {tr(p)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr("Konum ve saat notu")}
            <input name="note" maxLength={250} />
          </label>
          <label>
            {tr("Ödeme yöntemi")}
            <select name="method">
              <option value="card">
                {tr("Güvenli Havuz Ödemesi · Kredi/Banka kartı")}
              </option>
              <option value="transfer">
                {tr("Kampüs İçi Güvenli Teslimat & Havale")}
              </option>
            </select>
          </label>
        </>
      ) : (
        <>
          <p className="inline">
            <MapPin size={18} />
            {tr(order.place)} {order.note}
          </p>
          <div className="blockBox">
            {order.method === "card"
              ? tr("Örnek banka kartı · •••• 4242")
              : tr("Kampüs içi teslimat · Havale onayı")}
          </div>
        </>
      )}
      <div className="between">
        <span>
          {rent
            ? n + " " + tr("gün ×") + " " + money(price)
            : tr("Satış fiyatı")}
        </span>
        <h3>{money(order?.total ?? price * n)}</h3>
      </div>
      <p>
        {tr(
          "Simülasyon · Gerçek kart bilgisi veya para transferi gerekmez. Onaylanan tutar teslim sonrası alıcı onayına kadar havuzda tutulur.",
        )}
      </p>
      <button className="btn orange" disabled={!n}>
        {order ? tr("Ödemeyi tamamla") : tr("Ödemeye geç")}
      </button>
    </form>
  );
}
