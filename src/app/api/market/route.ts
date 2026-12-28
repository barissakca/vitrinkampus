import {
  actor,
  demo,
  demoId,
  handle,
  limit,
  member,
  Problem,
  protect,
  reveal,
  rpc,
  service,
  local,
} from "@/server/core";
import {
  canonicalType,
  subcategories,
  popularCategories,
} from "@/lib/subcategories";
import { validTC, categories, places } from "@/lib/common";
import { z } from "zod";
export const dynamic = "force-dynamic";
async function inboxStatus(actor: string, seen: string[] = []) {
  if (demo)
    return (
      await (
        await local()
      ).query<{ result: unknown }>(
        "select public.inbox_status($1,$2::uuid[]) result",
        [actor, seen],
      )
    ).rows[0].result;
  const { data, error } = await service().rpc("inbox_status", { actor, seen });
  if (error) throw error;
  return data;
}
type Snapshot = {
  me: import("@/lib/common").Profile | null;
  state: import("@/lib/common").State;
  team: import("@/lib/common").Team[];
};
// Only simultaneous reads of the same local demo identity can share a snapshot.
// The promise is discarded on settlement. Real accounts never use this map.
const pending = new Map<string | null, Promise<Snapshot>>();
function demoSnapshot(id: string | null) {
  const current = pending.get(id);
  if (current) return current;
  const request = local()
    .then(async (db) => {
      const result = await db.query<Snapshot>(
        `
 with viewer as materialized (
  select case when $1::uuid is not null then public.market($1,'me') end as me
 )
 select me, public.market(null,'team') as team,
 case when me->>'status'='verified' and me->>'suspended'='false'
 then public.discovery($1,'state')
 else public.market($2,'state') end as state
 from viewer`,
        [id, demoId(1)],
      );
      return result.rows[0];
    })
    .finally(() => pending.delete(id));
  pending.set(id, request);
  return request;
}
async function snapshot(id: string | null) {
  if (demo) return demoSnapshot(id);
  const [me, team] = await Promise.all([
    id ? rpc(id, "me") : null,
    rpc(null, "team"),
  ]);
  const state =
    me?.status === "verified" && !me.suspended
      ? await rpc(id, "state")
      : await rpc(demoId(1), "state").catch(() => null);
  return { me, state, team };
}
export async function GET(req: Request) {
  return handle(req, async () => {
    if (new URL(req.url).searchParams.has("unread"))
      return inboxStatus(await member());
    const { me, state, team } = await snapshot(await actor());
    const empty = {
      comments: [],
      sellers: [],
      cart: [],
      items: [],
      orders: [],
      messages: [],
      busy: [],
      favorites: [],
    };
    return {
      demo,
      me,
      team,
      ai:
        !!process.env.GROQ_API_KEY &&
        me?.status === "verified" &&
        !me.suspended,
      ...empty,
      ...(!me?.suspended && me?.status === "verified"
        ? state
        : state
          ? {
              items: state.items.filter(
                (x: { active: boolean; media: string[] }) =>
                  x.active && x.media[0].startsWith("/"),
              ),
              busy: state.busy,
              sellers: state.sellers.map((s: object) => ({
                ...s,
                avatar: null,
                banner: null,
              })),
              comments: state.comments.map((s: object) => ({
                ...s,
                avatar: null,
              })),
            }
          : {}),
    };
  });
}
const actions = [
  "saveSearch",
  "forgetSearch",
  "readNotices",
  "watch",
  "reportListing",
  "resolveReport",
  "want",
  "closeWant",
  "suggest",
  "profile",
  "comment",
  "reply",
  "removeComment",
  "cart",
  "payBasket",
  "issue",
  "dashboard",
  "refund",
  "resume",
  "suspend",
  "restore",
  "hide",
  "show",
  "queue",
  "review",
  "editTeam",
  "favorite",
  "archive",
  "banner",
  "editListing",
  "deleteListing",
  "markSold",
  "relist",
  "publish",
  "message",
  "seen",
  "decide",
  "checkout",
  "pay",
  "cancel",
  "deliver",
  "return",
  "finish",
  "rate",
  "identity",
  "onboarding",
] as const;
const personName = z
  .string()
  .trim()
  .max(50)
  .regex(/^\p{L}[\p{L}\p{M}]*(?:[ ’'-][\p{L}\p{M}]+)*$/u);
const basket = z.object({
  payment: z.uuid(),
  method: z.enum(["card", "transfer"]),
  items: z
    .array(
      z.object({
        listing: z.uuid(),
        kind: z.enum(["rent", "sale"]),
        cents: z.number().int().positive(),
        place: z.string().max(80),
        note: z.string().max(250).optional(),
        starts: z.iso.date().optional(),
        ends: z.iso.date().optional(),
      }),
    )
    .min(1),
});
const profile = z.object({
  first_name: personName,
  last_name: personName,
  nickname: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,24}$/),
  bio: z.string().trim().max(250),
  avatar: z.string().max(512),
});
const identity = z.object({
  name: z
    .string()
    .trim()
    .max(80)
    .regex(/^\p{L}+(?:[ '-]\p{L}+)* \p{L}+$/u),
  tc: z.string().refine(validTC),
  student: z
    .string()
    .trim()
    .regex(/^[\w-]{3,30}$/),
  department: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^05\d{9}$/),
});
const short = z.string().trim();
const product = { listing: z.uuid() },
  target = { id: z.uuid() };
const campusName = short.max(65).regex(/^[\p{L}\p{N} .’'()-]*$/u);
const book = {
  author: short.max(90),
  isbn: short.regex(/^(?:[0-9]{9}[0-9X]|[0-9]{13})?$/),
  course: short.max(30),
  year: short.regex(/^(?:[12][0-9]{3})?$/),
  notes: short.max(60),
};
const discoveryInputs = {
  saveSearch: z.object({
    label: short.min(2).max(50),
    filters: z.record(
      z.enum([
        "category",
        "mode",
        "q",
        "min",
        "max",
        "domain",
        "campus",
        "point",
        "start",
        "end",
        "score",
        "brand",
        "product_type",
        "color",
        "size",
        "model",
        ...Object.keys(book),
      ]),
      short.max(150),
    ),
  }),
  forgetSearch: z.object(target),
  readNotices: z.object({ tokens: z.array(z.string().max(100)).max(200) }),
  watch: z.object({ ...product, muted: z.boolean() }),
  reportListing: z.object({
    ...product,
    reason: z.enum([
      "Yanıltıcı bilgi",
      "Yanlış kategori",
      "Şüpheli ödeme talebi",
      "Uygunsuz içerik",
      "Diğer",
    ]),
    note: short.max(500),
  }),
  resolveReport: z.object({
    ...target,
    hide: z.boolean(),
    note: short.min(5).max(250),
  }),
  want: z.object({
    title: short.min(4).max(90),
    category: z.enum(categories),
    budget: z.coerce.number().positive().max(99999999),
    campus: campusName.min(2),
    course: book.course,
    body: short.max(500),
  }),
  closeWant: z.object(target),
  suggest: z.object({ ...target, ...product }),
};
export async function POST(req: Request) {
  return handle(req, async () => {
    const id = await member();
    limit("market:" + id, 90);
    const d = await req.json(),
      action = z.enum(actions).parse(d.action);
    if (Object.hasOwn(discoveryInputs, action)) {
      if (["want", "suggest", "reportListing", "saveSearch"].includes(action))
        limit(action + ":" + id, 12);
      return rpc(
        id,
        action,
        discoveryInputs[action as keyof typeof discoveryInputs].parse(d),
      );
    }
    if (action === "payBasket") return rpc(id, action, basket.parse(d));
    if (action === "seen")
      return inboxStatus(id, z.array(z.uuid()).min(1).max(100).parse(d.ids));
    if (action === "profile") return rpc(id, action, profile.parse(d));
    if (action === "onboarding") {
      const parsed = z
        .string()
        .trim()
        .regex(/^[a-zA-Z0-9_]{3,24}$/)
        .safeParse(d.nickname);
      if (!parsed.success)
        throw new Problem(
          "Kullanıcı adı 3–24 karakter olmalı; sadece harf, rakam ve alt çizgi (_) kullanabilirsin.",
        );
      const nick = parsed.data;
      if (demo) {
        try {
          await (
            await local()
          ).query(
            "update profiles set nickname=$1, display_name=$1, status='verified' where id=$2",
            [nick, id],
          );
        } catch (err: unknown) {
          if (
            err &&
            typeof err === "object" &&
            "code" in err &&
            err.code === "23505"
          )
            throw new Problem("Bu kullanıcı adı zaten kullanılıyor.");
          throw err;
        }
        return {};
      }
      const { error } = await service()
        .from("profiles")
        .update({ nickname: nick, display_name: nick, status: "verified" })
        .eq("id", id);
      if (error) {
        if (error.code === "23505")
          throw new Problem("Bu kullanıcı adı zaten kullanılıyor.");
        throw new Problem("Kullanıcı adı kaydedilemedi.");
      }
      return {};
    }
    if (action === "identity") {
      const data = identity.parse(d);
      return rpc(id, action, {
        ...protect(data, id),
        document: z.string().parse(d.document),
      });
    }
    if (action === "publish" || action === "editListing") {
      const type = canonicalType(
        z
          .string()
          .max(70)
          .parse(d.product_type ?? ""),
      );
      if (
        popularCategories.includes(type) &&
        !subcategories[d.category]?.includes(type)
      )
        throw new Problem("Alt kategori seçilen kategoriye ait değil.");
      d.product_type = type;
      if (d.details)
        d.details = z
          .object({
            campus: campusName,
            points: z.array(z.enum(places)).min(1).max(3),
            ...(d.category === "Kitap" ? book : {}),
          })
          .parse(d.details);
    }
    if (action === "queue") return (await rpc(id, action)).map(reveal);
    if (
      action === "publish" &&
      (!Array.isArray(d.media) ||
        d.media.some((path: string) => !path.startsWith(id + "/")))
    )
      throw new Problem("Dosya sahibi uyuşmuyor.");
    return rpc(id, action, d);
  });
}
