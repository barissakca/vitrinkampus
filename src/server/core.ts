import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
export { local } from "@/server/demo-db";
import { local } from "@/server/demo-db";
import {
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHmac,
} from "node:crypto";
import { edu } from "@/lib/common";
import { ZodError } from "zod";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const demo =
  process.env.NODE_ENV === "development" &&
  process.env.DEMO_MODE === "true" &&
  !url;
export const demoId = (n: number) => "10000000-0000-4000-8000-00000000000" + n;
const g = globalThis as typeof globalThis & {
  campusFiles?: Map<string, Buffer>;
  campusKey?: Buffer;
  campusLimits?: Map<string, number[]>;
};
export const files = (g.campusFiles ??= new Map());
export function limit(id: string, n: number) {
  const map = (g.campusLimits ??= new Map<string, number[]>());
  const hits = (map.get(id) || []).filter((t) => Date.now() - t < 60000);
  if (hits.length >= n)
    throw new Problem("Çok sık istek gönderdiniz. Bir dakika bekleyin.");
  map.set(id, [...hits, Date.now()]);
}
export class Problem extends Error {}
export async function handle(req: Request, run: () => Promise<unknown>) {
  try {
    if (
      demo &&
      !["localhost", "127.0.0.1", "[::1]"].includes(
        (req.headers.get("host") || "").replace(/:\d+$/, ""),
      )
    )
      throw new Problem("Demo yalnızca yerel erişime açık.");
    if (req.method === "POST") {
      const origin = req.headers.get("origin");
      const reqHost =
        req.headers.get("x-forwarded-host") || req.headers.get("host");
      let sameHost = false;
      try {
        sameHost = !!origin && !!reqHost && new URL(origin).host === reqHost;
      } catch {}
      if (
        !origin ||
        (demo
          ? !sameHost
          : origin !== process.env.NEXT_PUBLIC_SITE_URL && !sameHost)
      )
        throw new Problem("Site adresini kontrol edin.");
    }
    const result = await run();
    return result instanceof Response
      ? result
      : Response.json(result ?? {}, {
          headers: { "Cache-Control": "private, no-store" },
        });
  } catch (e) {
    const message =
      e instanceof Problem
        ? e.message
        : e instanceof ZodError
          ? "Alanları kontrol edin. Geçersiz bilgi veya dosya."
          : "İşlem tamamlanamadı. Bağlantı ve sunucu ayarlarını kontrol edin.";
    if (!(e instanceof Problem || e instanceof ZodError))
      console.error(
        "Vitrin API",
        e instanceof Error ? e.name : "Sunucu hatası",
      );
    return Response.json({ error: message }, { status: 400 });
  }
}
export async function auth() {
  if (!url || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    throw new Problem("Supabase yapılandırılmadı.");
  const jar = await cookies();
  return createServerClient(
    url,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (entries) =>
          entries.forEach(({ name, value, options }) =>
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            }),
          ),
      },
    },
  );
}
export function service() {
  if (!url || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Problem("Sunucu anahtarı eksik.");
  return createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
// A valid Supabase session alone cannot bypass the app's mailbox challenge.
export function otpProof(purpose: "challenge" | "session", data: string) {
  return createHmac("sha256", key("otp-" + purpose))
    .update(data)
    .digest("base64url");
}
export async function actor() {
  if (demo) {
    const key = (await cookies()).get("vk-demo")?.value;
    return key && /^[1-5]$/.test(key) ? demoId(+key) : null;
  }
  const jar = await cookies(),
    proof = jar.get("vk-otp")?.value;
  if (!proof) return null;
  const client = await auth();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user?.email_confirmed_at || !user.email || !edu(user.email)) return null;
  const { data } = await client.auth.getClaims();
  const sid = data?.claims.session_id;
  return sid &&
    data?.claims.sub === user.id &&
    proof === otpProof("session", sid + ":" + user.id + ":" + user.email)
    ? user.id
    : null;
}
export async function member() {
  const id = await actor();
  if (!id) throw new Problem("Önce giriş yapın.");
  return id;
}
export async function rpc(
  actor: string | null,
  action: string,
  d: unknown = {},
) {
  try {
    const fn = [
      "saveSearch",
      "forgetSearch",
      "readNotices",
      "watch",
      "reportListing",
      "resolveReport",
      "want",
      "closeWant",
      "suggest",
      "favorite",
      "publish",
      "editListing",
      "dashboard",
      "state",
    ].includes(action)
      ? "discovery"
      : "market";
    if (action === "payBasket") {
      if (demo)
        return (
          await (
            await local()
          ).query<{ result: unknown }>(
            "select public.pay_basket($1,$2::jsonb) result",
            [actor, JSON.stringify(d)],
          )
        ).rows[0].result;
      const { data, error } = await service().rpc("pay_basket", { actor, d });
      if (error) throw error;
      return data;
    }
    if (action === "profile") {
      if (demo)
        return (
          await (
            await local()
          ).query<{ result: unknown }>(
            "select public.save_profile($1,$2::jsonb) result",
            [actor, JSON.stringify(d)],
          )
        ).rows[0].result;
      const { data, error } = await service().rpc("save_profile", { actor, d });
      if (error) throw error;
      return data;
    }
    if (demo)
      return (
        await (
          await local()
        ).query<{ result: any }>(
          `select public.${fn}($1,$2,$3::jsonb) result`,
          [actor, action, JSON.stringify(d)],
        )
      ).rows[0].result;
    const { data, error } = await service().rpc(fn, { actor, action, d });
    if (error) throw error;
    return data;
  } catch (err) {
    const e = err as { code?: string; message: string };
    if (e.code === "P0001") throw new Problem(e.message);
    if (e.code === "23505") throw new Problem("Bu kayıt zaten mevcut.");
    if (e.code?.startsWith("23") || e.code?.startsWith("22"))
      throw new Problem("Alanları, tutarları ve tarihleri kontrol edin.");
    throw err;
  }
}
function secret() {
  if (demo) return (g.campusKey ??= randomBytes(32));
  if (!/^[0-9a-f]{64}$/i.test(process.env.IDENTITY_KEY || ""))
    throw new Problem("Kimlik şifreleme anahtarı yapılandırılmadı.");
  return Buffer.from(process.env.IDENTITY_KEY!, "hex");
}
function key(context: string) {
  return createHmac("sha256", secret()).update(context).digest();
}
export function protect(data: { tc: string; name: string }, id: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key("data"), iv);
  cipher.setAAD(Buffer.from(id));
  const body = Buffer.concat([
    cipher.update(JSON.stringify(data)),
    cipher.final(),
  ]);
  return {
    name: data.name.split(" ")[0] + " " + data.name.split(" ").at(-1)![0] + ".",
    fingerprint: createHmac("sha256", key("index"))
      .update(data.tc)
      .digest("hex"),
    encrypted: Buffer.concat([iv, cipher.getAuthTag(), body]).toString(
      "base64",
    ),
  };
}
export function reveal(row: {
  id: string;
  encrypted: string;
  domain: string;
  submitted: string;
  document: string;
}) {
  const b = Buffer.from(row.encrypted, "base64"),
    c = createDecipheriv("aes-256-gcm", key("data"), b.subarray(0, 12));
  c.setAAD(Buffer.from(row.id));
  c.setAuthTag(b.subarray(12, 28));
  return {
    id: row.id,
    domain: row.domain,
    submitted: row.submitted,
    document: row.document,
    ...JSON.parse(
      Buffer.concat([c.update(b.subarray(28)), c.final()]).toString(),
    ),
  };
}
