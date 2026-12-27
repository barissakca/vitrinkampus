"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  ArrowLeft,
  ChevronRight,
  MessagesSquare,
  Send,
  LockKeyhole,
} from "lucide-react";
import { useLanguage } from "@/i18n/Preferences";
import { fileUrl, type Listing, type Chat } from "@/lib/common";
import { Avatar } from "@/components/Shop";
import { useCampus, command, values } from "@/components/context";

export default function Messages({
  listing,
  contact,
}: {
  listing?: string;
  contact?: string;
}) {
  const { state, open } = useCampus(),
    { t: tr, money, locale } = useLanguage();
  if (!state.me || state.me.status !== "verified" || state.me.suspended)
    return (
      <div className="empty">
        <h1>{tr("Mesajlar")}</h1>
        <button className="btn orange" onClick={() => open("profile")}>
          {state.me ? tr("Hesabıma git") : tr("Giriş yap")}
        </button>
      </div>
    );
  const me = state.me.id;
  const items = new Map(state.items.map((i) => [i.id, i]));
  const threads = new Map<string, Chat[]>();
  for (const x of state.messages) {
    if (x.sender !== me && x.recipient !== me) continue;
    const other = x.sender === me ? x.recipient : x.sender;
    const key = x.listing + ":" + other;
    const group = threads.get(key) ?? [];
    group.push(x);
    threads.set(key, group);
  }
  const item = items.get(listing ?? "");
  const peer = contact ?? item?.owner;
  const selected = listing + ":" + peer;
  const thread = threads.get(selected) ?? [];
  const valid =
    item &&
    peer &&
    peer !== me &&
    (peer === item.owner || (me === item.owner && thread.length > 0));
  const avatar = (id: string) => state.sellers.find((s) => s.id === id)?.avatar;
  const rows = Array.from(threads, ([key, list]) => ({
    key,
    unread: list.filter((x) => x.recipient === me && !x.read_at).length,
    last: list[list.length - 1],
  })).sort(
    (a, b) => Date.parse(b.last.created_at) - Date.parse(a.last.created_at),
  );
  return (
    <div className={"mailbox" + (valid ? " chatSelected" : "")}>
      <section className="mailList">
        <h1>
          {tr("Mesajlar")} <span>{rows.length}</span>
        </h1>
        {!rows.length && (
          <p>{tr("Bir ilandan mesaj veya fiyat teklifi gönderebilirsin.")}</p>
        )}
        {rows.map(({ key, last, unread }) => {
          const other = last.sender === me ? last.recipient : last.sender;
          return (
            <Link
              key={key}
              scroll={false}
              aria-current={selected === key ? "page" : undefined}
              href={{
                pathname: "/mesajlar",
                query: { ilan: last.listing, kisi: other },
              }}
            >
              <Avatar name={last.peer} path={avatar(other)} />
              <div>
                <b>{last.peer}</b>
                <strong>{items.get(last.listing)?.title}</strong>
                <small>{last.price ? money(last.price) : last.body}</small>
              </div>
              <time>
                {new Date(last.created_at).toLocaleDateString(locale, {
                  day: "numeric",
                  month: "short",
                })}
                {unread > 0 && (
                  <span
                    className="threadCount"
                    aria-label={unread + " " + tr("okunmamış mesaj")}
                  >
                    {unread}
                  </span>
                )}
              </time>
            </Link>
          );
        })}
      </section>
      {valid ? (
        <Conversation
          key={me + selected}
          item={item}
          peer={peer}
          thread={thread}
          avatar={avatar(peer)}
        />
      ) : (
        <div className="mailIdle">
          <MessagesSquare size={46} strokeWidth={1.5} />
          <h2>{tr("Mesajlar ve teklifler")}</h2>
          <p>
            {rows.length
              ? tr("Bir sohbet seç.")
              : tr("Bir ilandan mesaj veya fiyat teklifi gönderebilirsin.")}
          </p>
        </div>
      )}
    </div>
  );
}

function Conversation({
  item,
  peer,
  thread,
  avatar,
}: {
  item: Listing;
  peer: string;
  thread: Chat[];
  avatar?: string | null;
}) {
  const { state, run, open, refresh, busy, view } = useCampus(),
    { t: tr, locale, money } = useLanguage();
  const me = state.me!.id,
    name = thread[0]?.peer || item.name;
  const [kind, setKind] = useState("");
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [thread.length]);
  const unreadKey = thread
    .filter((x) => x.recipient === me && !x.read_at)
    .map((x) => x.id)
    .join(",");
  const sending = useRef(false);
  useEffect(() => {
    const root = log.current;
    if (!root || !unreadKey || busy || view) return;
    let timer: ReturnType<typeof setTimeout>;
    const visible = new Set<string>();
    const submit = async () => {
      if (
        document.hidden ||
        !document.hasFocus() ||
        sending.current ||
        !visible.size
      )
        return;
      sending.current = true;
      try {
        await command("seen", { ids: Array.from(visible).slice(0, 100) });
        await refresh();
      } catch {
        /* The next conversation refresh retries pending receipts. */
      } finally {
        sending.current = false;
      }
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(submit, 350);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const row of entries) {
          const id = (row.target as HTMLElement).dataset.unread!;
          if (row.isIntersecting && row.intersectionRatio >= 0.1)
            visible.add(id);
          else visible.delete(id);
        }
        schedule();
      },
      { threshold: 0.1 },
    );
    root
      .querySelectorAll("[data-unread]")
      .forEach((node) => observer.observe(node));
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("focus", schedule);
    const retry = setInterval(schedule, 5000);
    return () => {
      clearInterval(retry);
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("focus", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [unreadKey, view, busy, refresh]);
  return (
    <div className="conversation" data-peer={peer} data-listing={item.id}>
      <div className="chatHead">
        <Link href="/mesajlar" aria-label={tr("Mesajlar")}>
          <ArrowLeft size={20} />
        </Link>
        <Avatar name={name} path={avatar} />
        <b>{name}</b>
        <LockKeyhole size={16} />
      </div>
      <a href={"/urun/" + item.id} className="chatProduct">
        <img src={fileUrl(item.media[0])} alt="" />
        <div>
          <b>{item.title}</b>
          <small>
            {item.sale
              ? money(item.sale)
              : money(item.rent!) + " " + tr("/ gün")}
          </small>
        </div>
        <ChevronRight size={18} />
      </a>
      <div ref={log} className="chatLog" role="log" aria-label={tr("Mesajlar")}>
        {!thread.length && (
          <p className="privateNote">
            <LockKeyhole size={15} />
            {tr("Bu konuşmayı yalnızca sen ve satıcı görebilirsiniz.")}
          </p>
        )}
        {thread.map((x) => (
          <div
            key={x.id}
            data-unread={x.recipient === me && !x.read_at ? x.id : undefined}
            className={"bubble " + (x.sender === me ? "own" : "")}
          >
            {x.body}
            {x.price && (
              <>
                <strong>
                  {x.kind === "rent" ? tr("Günlük") : tr("Satış")}{" "}
                  {tr("teklifi ·")} {money(x.price)}
                </strong>
                {x.decision ? (
                  <p>
                    {
                      {
                        accepted: tr("Kabul edildi"),
                        rejected: tr("Reddedildi"),
                        used: tr("Kullanıldı"),
                      }[x.decision]
                    }
                  </p>
                ) : (
                  x.recipient === me && (
                    <div className="row">
                      {[false, true].map((accept) => (
                        <button
                          key={String(accept)}
                          className="outline"
                          onClick={() =>
                            run(async () => {
                              await command("decide", { id: x.id, accept });
                              await refresh();
                            })
                          }
                        >
                          {accept ? tr("Kabul") : tr("Ret")}
                        </button>
                      ))}
                    </div>
                  )
                )}
                {x.sender === me &&
                  x.decision === "accepted" &&
                  item.active && (
                    <button
                      className="btn dark"
                      onClick={() =>
                        open("checkout", { item, kind: x.kind, offer: x })
                      }
                    >
                      {tr("Teklifle devam et")}
                    </button>
                  )}
              </>
            )}
            <small title={new Date(x.created_at).toLocaleString(locale)}>
              {new Date(x.created_at).toLocaleTimeString(locale, {
                hour: "2-digit",
                minute: "2-digit",
              })}
              {x.sender === me && (
                <span
                  className={x.read_at ? "receipt seen" : "receipt"}
                  title={
                    x.read_at
                      ? new Date(x.read_at).toLocaleString(locale)
                      : undefined
                  }
                >
                  {x.read_at ? <CheckCheck size={16} /> : <Check size={14} />}
                  {x.read_at ? tr("Görüldü") : tr("Gönderildi")}
                </span>
              )}
            </small>
          </div>
        ))}
      </div>
      {item.active ? (
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              d = values(form);
            run(async () => {
              await command("message", {
                ...d,
                body: d.body.trim(),
                listing: item.id,
                recipient: peer,
                kind: kind || null,
              });
              form.reset();
              setKind("");
              await refresh();
            });
          }}
        >
          {me !== item.owner && (
            <select
              aria-label={tr("Mesaj türü")}
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="">{tr("Mesaj")}</option>
              {item.sale && <option value="sale">{tr("Satış teklifi")}</option>}
              {item.rent && (
                <option value="rent">{tr("Günlük kira teklifi")}</option>
              )}
            </select>
          )}
          {kind && (
            <input
              name="price"
              required
              min=".01"
              step=".01"
              type="number"
              placeholder={tr("Teklif (₺)")}
            />
          )}
          <div className="draft">
            <input
              name="body"
              autoComplete="off"
              aria-label={tr("Mesaj")}
              pattern={kind ? undefined : ".*\\S.*"}
              maxLength={1000}
              required={!kind}
              placeholder={tr("Mesajını yaz...")}
            />
            <button
              disabled={busy}
              className="btn orange"
              aria-label={tr("Gönder")}
            >
              <Send size={18} />
              <span>{tr("Gönder")}</span>
            </button>
          </div>
        </form>
      ) : (
        <p className="compose">{tr("İlan kapalı.")}</p>
      )}
    </div>
  );
}
