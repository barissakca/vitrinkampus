import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/Preferences";
import { useCampus, command, values } from "./context";
import { Approvals } from "./Account";
import { Avatar } from "./Shop";
import { type Listing, fileUrl } from "@/lib/common";
const tabs = [
  "Kitle",
  "Üyeler",
  "İlanlar",
  "Başvurular",
  "İtirazlar",
  "Kayıtlar",
  "Şikâyetler",
];
type Dashboard = {
  reports?: {
    id: string;
    listing: string;
    member: string;
    reason: string;
    note: string;
    decision: string;
    moderator: string;
    created_at: string;
  }[];
  members: {
    id: string;
    email: string;
    nickname: string;
    name: string;
    bio: string;
    avatar: string;
    status: string;
    trust: number;
    admin: boolean;
    suspended: boolean;
    created_at: string;
  }[];
  listings: Listing[];
  analytics: { unique: number; hits: number; mobile: number };
  pages: { page: string; hits: number }[];
  issues: {
    id: string;
    role: string;
    title: string;
    buyer: string;
    seller: string;
    issue: string;
  }[];
  log: {
    subject: string;
    note: string;
    operation: string;
    created_at: string;
    moderator: string;
  }[];
};
const actions: Record<string, string> = {
  suspend: "Hesabı askıya al",
  restore: "Hesabı aç",
  hide: "İlanı gizle",
  show: "İlanı göster",
  refund: "İşlemi iptal et",
  resume: "İşleme devam et",
};
export function Admin() {
  const { t: tr, locale, errorText } = useLanguage();

  const { state, notify, refresh, run } = useCampus(),
    [data, setData] = useState<Dashboard>(),
    [tab, setTab] = useState(0),
    [q, setQ] = useState("");
  async function load() {
    setData(await command("dashboard"));
  }
  useEffect(() => {
    load().catch((e) => notify(errorText(e.message)));
  }, [tab]);
  const name = (id: string) =>
    data?.members.find((x) => x.id === id)?.name ||
    data?.listings.find((x) => x.id === id)?.title ||
    id;
  const found = (text: string) =>
    text.toLocaleLowerCase(locale).includes(q.trim().toLocaleLowerCase(locale));
  function controls(id: string, ...options: string[]) {
    return (
      <form
        className="stack compact"
        onSubmit={(e) => {
          e.preventDefault();
          const d = values(e.currentTarget),
            op = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
              "value",
            );
          if (
            op &&
            confirm(tr(actions[op]) + " " + tr("işlemi uygulansın mı?"))
          )
            run(async () => {
              await command(op, { id, ...d });
              await load();
              await refresh();
              notify(tr("İşlem kaydedildi."));
            });
        }}
      >
        <input
          name="note"
          required
          minLength={3}
          maxLength={500}
          placeholder={tr("İşlem gerekçesi")}
        />
        <div className="row">
          {options.map((op) => (
            <button key={op} className="outline" value={op}>
              {tr(actions[op])}
            </button>
          ))}
        </div>
      </form>
    );
  }
  return (
    <section className="stack console">
      <h2>{tr("Yönetici paneli")}</h2>
      <div className="tabs">
        {tabs.map((label, i) => (
          <button
            key={label}
            className={i === tab ? "active" : ""}
            onClick={() => {
              setTab(i);
              setQ("");
            }}
          >
            {tr(label)}
          </button>
        ))}
      </div>
      {!data ? (
        <p>{tr("Yükleniyor…")}</p>
      ) : (
        <>
          {tab === 0 && (
            <>
              <h3>{tr("Son 30 gün")}</h3>
              <p>
                {tr(
                  "Ölçüme izin veren tarayıcılardaki ziyaretler. Bir öğrenci birden fazla cihaz kullanabilir.",
                )}
              </p>
              <div className="row stats">
                {[
                  [tr("Tekil tarayıcı"), data.analytics.unique],
                  [tr("Görüntüleme"), data.analytics.hits],
                  [tr("Mobil görüntüleme"), data.analytics.mobile],
                ].map(([k, v]) => (
                  <div key={k}>
                    {k}
                    <b>{v}</b>
                  </div>
                ))}
              </div>
              {data.pages.map((x) => (
                <div className="between" key={x.page}>
                  <strong>{tr(x.page)}</strong>
                  <progress max={data.analytics.hits} value={x.hits} />
                  {x.hits}
                </div>
              ))}
              <button className="outline" onClick={() => run(load)}>
                {tr("İstatistikleri yenile")}
              </button>
            </>
          )}
          {[1, 2].includes(tab) && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr("Ad, başlık veya e-posta ara")}
            />
          )}
          {tab === 1 &&
            data.members
              .filter((m) => found([m.name, m.nickname, m.email].join(" ")))
              .map((m) => (
                <details key={m.id} className="paper">
                  <summary>
                    {m.name} · {m.email} ·{" "}
                    {m.suspended
                      ? tr("Askıda")
                      : m.status === "verified"
                        ? tr("Doğrulandı")
                        : m.status === "rejected"
                          ? tr("Reddedildi")
                          : tr("Bekliyor")}
                  </summary>
                  <div className="stack">
                    <div className="sellerMini">
                      <Avatar name={m.name} path={m.avatar} />
                      {m.nickname || m.name} {tr("· Güven")} {m.trust}/100
                    </div>
                    <p>{m.bio}</p>
                    <p>
                      {tr("Katılım")}{" "}
                      {new Date(m.created_at).toLocaleDateString(locale)} ·{" "}
                      {data.listings.filter((x) => x.owner === m.id).length}{" "}
                      {tr("ilan")}
                    </p>
                    {!m.suspended &&
                      m.status === "verified" &&
                      state.sellers.some((s) => s.id === m.id) && (
                        <a href={"/satici/" + m.id}>{tr("Profili aç ↗")}</a>
                      )}
                    {!m.admin &&
                      controls(m.id, m.suspended ? "restore" : "suspend")}
                  </div>
                </details>
              ))}
          {tab === 2 &&
            data.listings
              .filter((x) => found(x.title + " " + x.name))
              .map((x) => (
                <details className="paper" key={x.id}>
                  <summary>
                    {x.title} · {x.name} ·{" "}
                    {!x.active
                      ? tr("Kapalı")
                      : x.hidden
                        ? tr("Gizli")
                        : tr("Yayında")}
                  </summary>
                  <div className="stack">
                    <img
                      className="proof"
                      src={fileUrl(x.media[0])}
                      alt={x.title}
                    />
                    <p>{x.description}</p>
                    {x.active && !x.hidden && (
                      <a href={"/urun/" + x.id}>{tr("İlanı aç ↗")}</a>
                    )}
                    {x.active && controls(x.id, x.hidden ? "show" : "hide")}
                  </div>
                </details>
              ))}
          {tab === 6 && (
            <div className="stack">
              {!data.reports?.length && <p>Henüz ilan bildirimi yok.</p>}
              {data.reports
                ?.filter((r) =>
                  found([r.reason, name(r.listing), r.note].join(" ")),
                )
                .map((r) => (
                  <form
                    key={r.id}
                    className="stack vkInset"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const d = values(e.currentTarget);
                      const hide =
                        (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                          "value",
                        ) === "hide";
                      run(async () => {
                        await command("resolveReport", {
                          id: r.id,
                          ...d,
                          hide,
                        });
                        await load();
                        await refresh();
                      });
                    }}
                  >
                    <a
                      href={"/urun/" + r.listing}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {name(r.listing)} ↗
                    </a>
                    <b>{r.reason}</b>
                    <small>
                      {name(r.member)} ·{" "}
                      {new Date(r.created_at).toLocaleString(locale)}
                    </small>
                    <p>{r.note}</p>
                    {r.decision ? (
                      <p>
                        {name(r.moderator)} · {r.decision}
                      </p>
                    ) : (
                      <>
                        <input
                          name="note"
                          required
                          minLength={5}
                          maxLength={250}
                          placeholder="Karar gerekçesi"
                        />
                        <div className="vkPoints">
                          <button value="hide">İlanı gizle</button>
                          <button value="dismiss">Bildirimi kapat</button>
                        </div>
                      </>
                    )}
                  </form>
                ))}
            </div>
          )}
          {tab === 3 && <Approvals />}
          {tab === 4 &&
            (!data.issues.length ? (
              <p>{tr("Açık itiraz yok.")}</p>
            ) : (
              data.issues.map((i) => (
                <div className="stack paper" key={i.id}>
                  <h3>{i.title}</h3>
                  <p>
                    {tr(i.role)} · {i.issue}
                  </p>
                  <p>
                    {tr("Alıcı")} {name(i.buyer)} {tr("· Satıcı")}{" "}
                    {name(i.seller)}
                  </p>
                  {[i.buyer, i.seller].includes(state.me!.id) ? (
                    <p>
                      {tr(
                        "Taraf olduğunuz işlemi başka bir yönetici incelemeli.",
                      )}
                    </p>
                  ) : (
                    controls(i.id, "refund", "resume")
                  )}
                </div>
              ))
            ))}
          {tab === 5 &&
            (!data.log.length ? (
              <p>{tr("Henüz işlem kaydı yok.")}</p>
            ) : (
              data.log.map((x, i) => (
                <div className="paper" key={i}>
                  <strong>
                    {tr(actions[x.operation])} · {name(x.subject)}
                  </strong>
                  <p>{x.note}</p>
                  <small>
                    {name(x.moderator)} ·{" "}
                    {new Date(x.created_at).toLocaleString(locale)}
                  </small>
                </div>
              ))
            ))}
        </>
      )}
    </section>
  );
}
