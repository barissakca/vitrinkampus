import {
  attributes,
  grade,
  meetingPoints,
  today,
  days,
  type Listing,
  type State,
  type Busy,
} from "./common";
import { norm, rootDomain, universityText } from "./universities";
export const books = {
  author: "Yazar",
  isbn: "ISBN",
  course: "Ders kodu",
  year: "Baskı yılı",
  notes: "Sayfa durumu",
};
export const bookKeys = Object.keys(books) as (keyof typeof books)[];
export const notes = ["Temiz", "Altı çizili", "Not alınmış", "Eksik sayfalı"];
export const emptyFilter = {
  min: "",
  max: "",
  domain: "",
  campus: "",
  point: "",
  start: "",
  end: "",
  score: "",
  brand: "",
  product_type: "",
  color: "",
  size: "",
  model: "",
  author: "",
  isbn: "",
  year: "",
  course: "",
  notes: "",
};
export type Filters = typeof emptyFilter;
export const compact = (v: string) => norm(v).replace(/[\s-]/g, "");
export function validDates(start: string, end: string) {
  const n = days(start, end);
  const iso = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    new Date(v).toISOString().slice(0, 10) === v;
  return n >= 1 && n <= 366 && iso(start) && iso(end) && start >= today();
}
export function matches(
  x: Listing,
  f: Record<string, string>,
  busy: Busy[],
  extra = "",
) {
  if (
    !x.active ||
    (f.category && f.category !== "Tüm İlanlar" && f.category !== x.category)
  )
    return false;
  const rent = f.mode === "2",
    price = Number(rent ? x.rent : x.sale || x.rent);
  if (
    (rent && !x.rent) ||
    (f.mode === "1" && !x.sale) ||
    (f.min && price < +f.min) ||
    (f.max && price > +f.max)
  )
    return false;
  if (rent && !!f.start !== !!f.end) return false;
  if (
    rent &&
    f.start &&
    f.end &&
    (!validDates(f.start, f.end) ||
      busy.some(
        (b) => b.listing === x.id && b.starts <= f.end && b.ends >= f.start,
      ))
  )
    return false;
  if (
    (f.domain && rootDomain(f.domain) !== rootDomain(x.domain)) ||
    (f.campus && norm(x.details?.campus || "") !== norm(f.campus)) ||
    (f.point && !meetingPoints(x).includes(f.point)) ||
    (f.score && grade(x.condition) !== f.score)
  )
    return false;
  if (
    (Object.keys(attributes) as (keyof typeof attributes)[]).some(
      (k) => f[k] && x[k] !== f[k],
    )
  )
    return false;
  if (
    bookKeys.some(
      (k) => f[k] && !compact(x.details?.[k] || "").includes(compact(f[k])),
    )
  )
    return false;
  if (!f.q) return true;
  const text = norm(
    [
      x.title,
      x.category,
      x.description,
      x.brand,
      x.model,
      x.product_type,
      x.color,
      x.size,
      universityText(x.domain),
      x.details?.campus,
      ...bookKeys.map((k) => x.details?.[k]),
      extra,
    ].join(" "),
  );
  return (
    norm(f.q)
      .split(/\s+/)
      .every((w) => text.includes(w)) ||
    [x.details?.isbn, x.details?.course].some(
      (v) => v && compact(f.q) && compact(v).includes(compact(f.q)),
    )
  );
}
export function similar(item: Listing, items: Listing[]) {
  const price = (x: Listing) => Number(item.sale && x.sale ? x.sale : x.rent);
  const rank = (x: Listing) =>
    (item.product_type && item.product_type === x.product_type ? 8 : 0) +
    (rootDomain(item.domain) === rootDomain(x.domain) ? 2 : 0) +
    (item.details?.campus && item.details.campus === x.details?.campus
      ? 1
      : 0) -
    Math.abs(price(x) - price(item)) / Math.max(price(x), price(item), 1);
  return items
    .filter(
      (x) =>
        x.active &&
        x.id !== item.id &&
        x.category === item.category &&
        ((x.sale && item.sale) || (x.rent && item.rent)),
    )
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 4);
}
export function notices(state: State, money: (n: number) => string) {
  const list: { token: string; title: string; id: string; reason: string }[] =
    [];
  const read = new Set(state.reads);
  for (const x of state.items) {
    if (!x.active || x.owner === state.me?.id) continue;
    const w = state.watches?.[x.id];
    if (w && !w.muted)
      for (const k of ["sale", "rent"] as const) {
        const was = w[k],
          now = x[k];
        if (was && now && now < was)
          list.push({
            id: x.id,
            title: x.title,
            token: k + x.id + ":" + now,
            reason:
              (k === "rent" ? "Günlük kira" : "Satış fiyatı") +
              " düştü · " +
              money(was) +
              " → " +
              money(now),
          });
      }
    const found = state.searches?.filter(
      (s) =>
        Date.parse(x.created_at) > Date.parse(s.created_at) &&
        matches(x, s.filters, state.busy),
    );
    if (found?.length)
      list.push({
        id: x.id,
        title: x.title,
        token: "new" + x.id,
        reason: "Yeni ilan · " + found.map((s) => s.label).join(", "),
      });
  }
  for (const w of state.wanted || [])
    if (w.member === state.me?.id)
      for (const id of w.suggestions)
        list.push({
          token: w.id + id,
          id,
          title: state.items.find((x) => x.id === id)?.title || w.title,
          reason: "Talebine öneri · " + w.title,
        });
  return list
    .map((n) => ({ ...n, read: read.has(n.token) }))
    .sort((a, b) => Number(a.read) - Number(b.read));
}
