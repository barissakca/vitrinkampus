import { createContext, useContext } from "react";
import type { State, Listing, Chat, Kind } from "@/lib/common";
export type Panel =
  | "login"
  | "profile"
  | "admin"
  | "how"
  | "detail"
  | "checkout"
  | "cart"
  | "report"
  | "alerts"
  | "save"
  | "filter";
export type View = {
  panel: Panel;
  item?: Listing;
  kind?: Kind;
  offer?: Chat;
};
type Campus = {
  state: State;
  view: View | null;
  open: (panel: Panel, params?: Omit<View, "panel">) => void;
  close: () => void;
  run: (fn: () => Promise<unknown>) => void;
  busy: boolean;
  refresh: () => Promise<void>;
  notify: (s: string) => void;
  favorite: (item: Listing) => void;
};
export const CampusContext = createContext<Campus>(null!);
export const useCampus = () => useContext(CampusContext);
let firstMarket = true;
export async function request(path: string, data?: unknown) {
  const isInitialMarket = path === "market" && !data && firstMarket;
  if (isInitialMarket) firstMarket = false;
  const silent =
    path.includes("unread") ||
    path === "preferences" ||
    (!data && !isInitialMarket);
  if (!silent && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("vk:busy", { detail: 1 }));
  }
  try {
    const res = await fetch(
      "/api/" + path,
      data
        ? {
            method: "POST",
            ...(data instanceof FormData
              ? { body: data }
              : {
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(data),
                }),
          }
        : { cache: "no-store" },
    );
    if (!res.headers.get("content-type")?.includes("application/json"))
      throw Error("Sunucu yanıt vermedi.");
    const json = await res.json();
    if (!res.ok) throw Error(json.error);
    if (path === "market" && !data && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("vk:me", { detail: json?.me ?? null }),
      );
    }
    return json;
  } finally {
    if (!silent && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("vk:busy", { detail: -1 }));
    }
  }
}
export function command(action: string, d: object = {}) {
  return request("market", { ...d, action });
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries()) as Record<
    string,
    string
  >;
}
