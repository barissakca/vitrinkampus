export function edu(email: string) {
  return (
    email.length <= 254 &&
    /^[a-z0-9_+%-]+(\.[a-z0-9_+%-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+edu\.tr$/i.test(
      email,
    )
  );
}
export function validTC(value: string) {
  if (!/^[1-9]\d{10}$/.test(value)) return false;
  const n = Array.from(value, Number);
  const odd = n[0] + n[2] + n[4] + n[6] + n[8],
    even = n[1] + n[3] + n[5] + n[7];
  return (
    (((7 * odd - even) % 10) + 10) % 10 === n[9] &&
    (odd + even + n[9]) % 10 === n[10]
  );
}
export const categories = [
  "Elektronik",
  "Kitap",
  "Ulaşım",
  "Müzik",
  "Ev & Yaşam",
  "Spor & Kamp",
  "Giyim",
  "Diğer",
] as const;
export const places = [
  "Merkez Kütüphane Önü",
  "Yemekhane Girişi",
  "Öğrenci Merkezi",
];
export type Kind = "sale" | "rent";
export type Attributes = {
  brand: string;
  model: string;
  product_type: string;
  color: string;
  size: string;
};
export const attributes = {
  brand: "Marka",
  model: "Model",
  product_type: "Ürün türü",
  color: "Renk",
  size: "Beden / ölçü",
};
export const grades: Record<number, string> = {
  10: "Yeni",
  9: "Az kullanılmış",
  8: "İyi",
  6: "Kullanılmış",
  4: "Kusurlu",
};
export const grade = (n: number | null) =>
  !n ? "Belirtilmedi" : grades[n >= 8 ? n : n >= 5 ? 6 : 4];
export type Seller = {
  banner: string | null;
  id: string;
  name: string;
  nickname: string | null;
  bio: string;
  avatar: string;
  trust: number;
  domain: string;
  since: string;
};
export type Feedback = {
  id: string;
  author: string;
  name: string;
  avatar: string;
  listing: string | null;
  seller: string | null;
  body: string;
  reply: string;
  stars: number;
  purchased: boolean;
  rented: boolean;
  created_at: string;
};
export type Details = Partial<
  Record<"campus" | "isbn" | "author" | "year" | "course" | "notes", string>
> & { points?: string[] };
export function meetingPoints(item?: Listing) {
  return item?.details?.points?.length ? item.details.points : places;
}
export type Listing = Attributes & {
  details?: Details;
  hidden: boolean;
  sold: boolean;
  deleted: boolean;
  id: string;
  owner: string;
  title: string;
  description: string;
  category: string;
  sale: number | null;
  rent: number | null;
  media: string[];
  condition: number | null;
  deposit: string | null;
  domain: string;
  name: string;
  trust: number;
  active: boolean;
  created_at: string;
};
export type Profile = {
  banner: string | null;
  first_name: string | null;
  last_name: string | null;
  nickname: string;
  avatar: string;
  bio: string;
  suspended: boolean;
  id: string;
  display_name: string;
  university_domain: string;
  balance: number;
  trust: number;
  status: string;
  admin: boolean;
  submitted: boolean;
};
export type Busy = { listing: string; starts: string; ends: string };
export type Order = Busy & {
  payment_id?: string | null;
  issue: string;
  resolution: string;
  id: string;
  buyer: string;
  seller: string;
  kind: Kind;
  total: number;
  method: string;
  place: string;
  note: string;
  status: string;
  handover?: string;
  returned?: string;
  report?: string;
  rated: boolean;
};
export type Chat = {
  read_at: string | null;
  id: string;
  listing: string;
  sender: string;
  recipient: string;
  body: string;
  price: number | null;
  kind: Kind;
  decision: string | null;
  peer: string;
  created_at: string;
};
export type Team = {
  slot: number;
  name: string;
  role: string;
  department: string;
};
export type State = {
  searches?: {
    id: string;
    label: string;
    created_at: string;
    filters: Record<string, string>;
  }[];
  watches?: Record<
    string,
    { sale: number | null; rent: number | null; muted?: boolean }
  >;
  reported?: string[];
  reads?: string[];
  wanted?: {
    id: string;
    member: string;
    name: string;
    domain: string;
    title: string;
    category: string;
    campus: string;
    course: string;
    body: string;
    budget: number;
    created_at: string;
    suggestions: string[];
  }[];
  comments: Feedback[];
  sellers: Seller[];
  cart: string[];
  me: Profile | null;
  demo: boolean;
  items: Listing[];
  busy: Busy[];
  orders: Order[];
  messages: Chat[];
  favorites: string[];
  team: Team[];
  ai: boolean;
};
export type Application = {
  id: string;
  domain: string;
  submitted: string;
  name: string;
  tc: string;
  phone: string;
  student: string;
  department: string;
  document: string;
};
export const money = (n: number) =>
  Number(n).toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " ₺";
export function fileUrl(path: string, bucket = "market-media") {
  return /^\/(?:[0-9]|1[0-9]|2[0-3])\.webp$/.test(path)
    ? path
    : "/api/media?bucket=" + bucket + "&path=" + encodeURIComponent(path);
}
export function days(a: string, b: string) {
  return a && b ? 1 + (Date.parse(b) - Date.parse(a)) / 86400000 : 0;
}
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul" }).format(
    new Date(),
  );
