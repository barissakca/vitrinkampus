import { useState } from "react";
import { useLanguage } from "@/i18n/Preferences";
import { fileUrl, type Order } from "@/lib/common";
import { command, useCampus, values, request } from "./context";
import { Media } from "./Media";
const phases: Record<string, string> = {
  Odeme_Bekleniyor: "Ödeme bekleniyor",
  Havuzda_Guvenli: "Havuzda güvende",
  Teslim_Edildi: "Teslim edildi",
  Tamamlandi: "Tamamlandı",
  Iptal: "İptal edildi",
};
function Ticket({ order: o }: { order: Order }) {
  const { t: tr, date, money, lang } = useLanguage();

  const { state, run, refresh } = useCampus(),
    [path, setPath] = useState("");
  const item = state.items.find((i) => i.id === o.listing);
  const buyer = o.buyer === state.me!.id,
    rent = o.kind === "rent",
    handover = !buyer && o.status === "Havuzda_Guvenli",
    back = buyer && rent && o.status === "Teslim_Edildi" && !o.returned;
  function act(action: string, data: object = {}) {
    run(async () => {
      await command(action, { id: o.id, ...data });
      await refresh();
      setPath("");
    });
  }
  return (
    <div className="stack blockBox compact">
      <b>
        {item?.title} · {money(o.total)}
      </b>
      {buyer && o.payment_id && (
        <small>
          {tr("Toplu ödeme")} · {o.payment_id.slice(0, 8).toUpperCase()}
        </small>
      )}
      {buyer && o.status === "Tamamlandi" && (
        <div className="row">
          {item &&
            !item.deleted &&
            !item.hidden &&
            (item.active || item.sold) && (
              <a className="outline" href={"/urun/" + o.listing + "#comments"}>
                {tr("Ürün yorumları ve sorular")}
              </a>
            )}
          <a className="outline" href={"/satici/" + o.seller + "#comments"}>
            {tr("Satıcı değerlendirmeleri")}
          </a>
        </div>
      )}
      <strong>
        {buyer ? tr("Alıcı") : tr("Satıcı")} · {tr(phases[o.status])}
      </strong>
      <p>
        {tr(o.place)} {o.note} ·{" "}
        {o.method === "card" ? tr("Kart") : tr("Havale")} {tr("(simülasyon)")}
      </p>
      {rent && (
        <small>
          {date(o.starts)} – {date(o.ends)}
        </small>
      )}
      {buyer && o.status === "Odeme_Bekleniyor" && (
        <div className="row">
          <button className="outline" onClick={() => act("cancel")}>
            {tr("İptal")}
          </button>
          <button className="btn dark" onClick={() => act("pay")}>
            {tr("Ödemeyi tamamla")}
          </button>
        </div>
      )}
      {o.issue && (
        <div className="warning">
          <b>
            {tr("İtiraz ·")}{" "}
            {o.resolution ? tr("Sonuçlandı") : tr("İncelemede")}
          </b>
          <p>{o.issue}</p>
          <p>{o.resolution}</p>
        </div>
      )}
      {!o.issue && ["Havuzda_Guvenli", "Teslim_Edildi"].includes(o.status) && (
        <details>
          <summary>{tr("İtiraz aç")}</summary>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              act("issue", values(e.currentTarget));
            }}
          >
            <p>
              {tr(
                "İnceleme sırasında teslim ve ödeme durur. Kişisel bilgi paylaşma.",
              )}
            </p>
            <textarea
              name="body"
              minLength={5}
              maxLength={500}
              required
              placeholder={tr("Sorunu anlat")}
            />
            <button className="outline">{tr("İncelemeye gönder")}</button>
          </form>
        </details>
      )}
      {(!o.issue || o.resolution) && (handover || back) && (
        <>
          {rent && (
            <>
              <p>
                {back ? tr("İade") : tr("Teslim")} {tr("fotoğrafı")}{" "}
                {path ? tr("yüklendi") : tr("gerekli")}
              </p>
              <Media bucket="order-proof" onUpload={([p]) => setPath(p)} />
            </>
          )}
          <button
            disabled={rent && !path}
            className="btn dark"
            onClick={() => act(back ? "return" : "deliver", { path })}
          >
            {back ? tr("İadeyi kaydet") : tr("Teslim ettim")}
          </button>
        </>
      )}
      {o.handover && (
        <div className="thumbs">
          {[o.handover, o.returned].map(
            (p, i) =>
              p && (
                <a
                  key={p}
                  target="_blank"
                  rel="noreferrer"
                  href={fileUrl(p, "order-proof")}
                >
                  <img
                    alt={i ? tr("İade") : tr("Teslim")}
                    src={fileUrl(p, "order-proof")}
                  />
                  {i ? tr("İade") : tr("Teslim")}
                </a>
              ),
          )}
        </div>
      )}
      {o.returned &&
        (o.report ? (
          <p>
            {tr("AI gözlemi ·")} {o.report}
          </p>
        ) : (
          <button
            disabled={!state.ai}
            className="outline"
            onClick={() =>
              run(async () => {
                await request("ai", { id: o.id, lang });
                await refresh();
              })
            }
          >
            {state.ai
              ? tr("Fotoğrafları Groq ile karşılaştır")
              : tr("Hasar analizi için Groq anahtarı gerekli")}
          </button>
        ))}
      {(!o.issue || o.resolution) &&
        buyer &&
        o.status === "Teslim_Edildi" &&
        !back && (
          <button className="btn orange" onClick={() => act("finish")}>
            {tr("Onayla ve ücreti aktar")}
          </button>
        )}
      {o.status === "Tamamlandi" && !o.rated && (
        <div className="between">
          {tr("Puan ver")}{" "}
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => act("rate", { stars: n })}>
              {n} ★
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Orders() {
  const { t: tr } = useLanguage();

  const { state } = useCampus();
  return state.orders.length ? (
    state.orders.map((o) => <Ticket key={o.id} order={o} />)
  ) : (
    <p>{tr("Henüz sipariş yok.")}</p>
  );
}
