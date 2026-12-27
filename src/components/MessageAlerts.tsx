import { useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import type { Chat } from "@/lib/common";
import { useLanguage } from "@/i18n/Preferences";
import { request } from "./context";

type Latest = Pick<Chat, "id" | "sender" | "listing" | "peer" | "created_at">;
type Status = { userId: string; count: number; latest: Latest | null };

export function MessageAlerts({
  me,
  messages,
  inbox,
}: {
  me: string;
  messages: Chat[];
  inbox: boolean;
}) {
  const { t: tr } = useLanguage();
  const [count, setCount] = useState(0);
  const [notice, setNotice] = useState<Latest | null>(null);
  const newest = useRef<Latest | null | undefined>(undefined);
  useEffect(() => {
    let stopped = false,
      pending = false;
    function update({ userId, count, latest }: Status) {
      if (stopped || userId !== me) return;
      setCount(count);
      const prev = newest.current;
      if (
        latest &&
        (!prev ||
          latest.created_at > prev.created_at ||
          (latest.created_at === prev.created_at && latest.id > prev.id))
      ) {
        newest.current = latest;
        if (
          prev !== undefined &&
          !document.querySelector(
            '[data-peer="' +
              latest.sender +
              '"][data-listing="' +
              latest.listing +
              '"]',
          )
        )
          setNotice(latest);
      } else if (prev === undefined) newest.current = null;
      if (!count) setNotice(null);
    }
    const unread = messages.filter((m) => m.recipient === me && !m.read_at);
    update({ userId: me, count: unread.length, latest: unread.at(-1) ?? null });
    if (inbox) return;
    async function poll() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        update(await request("market?unread=1"));
      } catch {
        /* Retry on the next poll. */
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(poll, 3000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [me, messages, inbox]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <>
      <a
        className="icon messageIcon"
        aria-label={
          tr("Mesajlarım") +
          (count ? " · " + count + " " + tr("okunmamış mesaj") : "")
        }
        href="/mesajlar"
      >
        <MessageCircle />
        {count > 0 && <b>{count > 99 ? "99+" : count}</b>}
      </a>
      {notice && (
        <div className="messageNotice" role="status">
          <a
            href={"/mesajlar?ilan=" + notice.listing + "&kisi=" + notice.sender}
          >
            <MessageCircle size={22} />
            <span>
              <b>{tr("Yeni mesaj")}</b>
              {notice.peer}
            </span>
          </a>
          <button aria-label={tr("Kapat")} onClick={() => setNotice(null)}>
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}
