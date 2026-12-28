"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { Profile } from "@/lib/common";

type Step = { title: string; body: string };

function buildSteps(name: string): Step[] {
  return [
    {
      title: `Hoş geldin, ${name}!`,
      body: "Ben Kampüs Rehberi. Vitrin Kampüs'te sadece doğrulanmış üniversitelilerle güvenle ikinci el alışveriş ve günlük kiralama yapabilirsin.",
    },
    {
      title: "Keşfet ve Filtrele",
      body: "Ana sayfadaki arama, kategori ve üniversite filtreleriyle kampüsündeki ilanları hızlıca bulabilir, aramalarını kaydedebilirsin.",
    },
    {
      title: "AI Destekli İlan Ver",
      body: "Üst menüdeki 'İlan ver' sayfasından ürün fotoğrafı yükle; yapay zeka asistanı başlık, kategori ve detayları senin için doldursun.",
    },
    {
      title: "Pazarlık ve Mesajlar",
      body: "Beğendiğin ilanda satıcıya mesaj atabilir veya doğrudan fiyat teklifi gönderebilirsin. Kabul edilen teklif ödeme ekranına otomatik yansır.",
    },
    {
      title: "Aranıyor ve Hesabım",
      body: "Aradığın ürünü bulamazsan 'Aranıyor' panosuna talep aç; siparişlerini, cüzdanını ve favorilerini 'Hesabım' menüsünden takip et.",
    },
  ];
}

export function SiteAssist() {
  const pathname = usePathname();
  const [navLoading, setNavLoading] = useState(false);
  const [busyCount, setBusyCount] = useState(0);
  const [me, setMe] = useState<Profile | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setNavLoading(false);
    if (timer.current) clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    const startNav = () => {
      setNavLoading(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setNavLoading(false), 5000);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:"))
        return;
      try {
        const next = new URL(anchor.href, window.location.href);
        if (next.origin === window.location.origin && next.href !== window.location.href) {
          startNav();
        }
      } catch {}
    };
    const onBeforeUnload = () => startNav();
    const onPageShow = () => setNavLoading(false);
    const onBusy = (e: Event) => {
      const delta = (e as CustomEvent<number>).detail || 0;
      setBusyCount((n) => Math.max(0, n + delta));
    };
    const onMe = (e: Event) => {
      const profile = (e as CustomEvent<Profile | null>).detail ?? null;
      setMe(profile);
      if (profile) {
        try {
          const key = "vk-tour-done-" + profile.id;
          if (!localStorage.getItem(key)) {
            setStep(0);
            setOpen(true);
          }
        } catch {}
      } else {
        setOpen(false);
      }
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("vk:busy", onBusy);
    window.addEventListener("vk:me", onMe);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("vk:busy", onBusy);
      window.removeEventListener("vk:me", onMe);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const finish = () => {
    setOpen(false);
    if (me) {
      try {
        localStorage.setItem("vk-tour-done-" + me.id, "1");
      } catch {}
    }
  };

  const loading = navLoading || busyCount > 0;
  const steps = me ? buildSteps(me.nickname || me.display_name || "Öğrenci") : [];
  const current = steps[step];

  return (
    <>
      {loading && (
        <div className="vkLoader" role="status" aria-label="Yükleniyor">
          <div className="vkSpinner" />
        </div>
      )}
      {me && (
        <div className="vkMascotWrap">
          {open && current && (
            <aside className="vkTourCard" aria-label="Kampüs Rehberi">
              <div className="vkTourHead">
                <strong>{current.title}</strong>
                <button
                  type="button"
                  className="vkTourClose"
                  onClick={finish}
                  aria-label="Kapat"
                >
                  ×
                </button>
              </div>
              <p>{current.body}</p>
              <div className="vkTourFoot">
                <span className="vkTourStep">
                  {step + 1} / {steps.length}
                </span>
                <div className="vkTourBtns">
                  {step > 0 && (
                    <button type="button" onClick={() => setStep((s) => s - 1)}>
                      Geri
                    </button>
                  )}
                  {step < steps.length - 1 ? (
                    <button
                      type="button"
                      className="vkPrimary"
                      onClick={() => setStep((s) => s + 1)}
                    >
                      İleri
                    </button>
                  ) : (
                    <button type="button" className="vkPrimary" onClick={finish}>
                      Anladım
                    </button>
                  )}
                </div>
              </div>
            </aside>
          )}
          <button
            type="button"
            className="vkMascotBtn"
            onClick={() => {
              if (!open) setStep(0);
              setOpen((v) => !v);
            }}
            aria-label="Kampüs Rehberi"
            title="Kampüs Rehberi"
          >
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M16 4L3 10.5L16 17L29 10.5L16 4Z" fill="#fff" />
              <path d="M26 12V18.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              <circle cx="16" cy="21" r="7" fill="#fff" fillOpacity="0.2" stroke="#fff" strokeWidth="2" />
              <circle cx="13.5" cy="20" r="1.2" fill="#fff" />
              <circle cx="18.5" cy="20" r="1.2" fill="#fff" />
              <path d="M13.5 23.2C14.3 24.1 17.7 24.1 18.5 23.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
