import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { handle, rpc, limit } from "@/server/core";
import { z } from "zod";
const pages = [
  "Vitrin",
  "İlan ver",
  "Ürün",
  "Satıcı",
  "Ekip",
  "Hakkımızda",
  "SSS",
  "KVKK",
  "Sözleşme",
  "Çerezler",
] as const;
export async function POST(req: Request) {
  return handle(req, async () => {
    const jar = await cookies(),
      d = await req.json();
    const action = z.enum(["allow", "deny", "view"]).parse(d.action);
    const opts = {
      path: "/",
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      maxAge: 180 * 86400,
    };
    const prev = jar.get("vk-audience")?.value;
    const hash = (t: string) => createHash("sha256").update(t).digest("hex");
    if (action === "deny") {
      jar.set("vk-choice", "deny", opts);
      jar.delete("vk-audience");
      if (prev) await rpc(null, "forget", { visitor: hash(prev) });
      return {};
    }
    if (action === "view" && jar.get("vk-choice")?.value !== "allow") return {};
    const page = z.enum(pages).parse(d.page),
      device = z.enum(["Mobil", "Masaüstü"]).parse(d.device);
    const id = prev || crypto.randomUUID();
    if (action === "allow") jar.set("vk-choice", "allow", opts);
    if (!prev)
      jar.set("vk-audience", id, {
        ...opts,
        maxAge: 30 * 86400,
        httpOnly: true,
      });
    limit("visit:" + hash(id), 60);
    await rpc(null, "visit", { visitor: hash(id), page, device });
    return {};
  });
}
