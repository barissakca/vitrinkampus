import {
  actor,
  demo,
  files,
  handle,
  local,
  limit,
  member,
  Problem,
  rpc,
  service,
} from "@/server/core";
import { download, photo, shortMp4 } from "@/server/media";
import { z } from "zod";
const buckets = z.enum(["student-docs", "market-media", "order-proof"]);
export async function POST(req: Request) {
  return handle(req, async () => {
    const id = await member();
    limit("files:" + id, 24);
    if (Number(req.headers.get("content-length")) > 21 * 1024 ** 2)
      throw new Problem("Dosya çok büyük.");
    const form = await req.formData();
    const bucket = buckets.parse(form.get("bucket")),
      file = form.get("file");
    const me = await rpc(id, "me");
    if (
      me.suspended ||
      (bucket === "student-docs") === (me.status === "verified")
    )
      throw new Problem("Bu yükleme için yetkiniz yok.");
    if (!(file instanceof File) || !file.size || file.size > 20 * 1024 ** 2)
      throw new Problem("Dosya boyutu en fazla 20 MB olabilir.");
    const video = bucket === "market-media" && file.type === "video/mp4";
    const input = Buffer.from(await file.arrayBuffer());
    if (video && !shortMp4(input))
      throw new Problem("En fazla 60 saniyelik bir MP4 yükleyin.");
    const body = video ? input : await photo(input);
    if (!video && body.length > 5 * 1024 ** 2)
      throw new Problem("Fotoğraf çok büyük.");
    const path = id + "/" + crypto.randomUUID() + (video ? ".mp4" : ".jpg");
    if (demo) {
      files.set(bucket + "/" + path, body);
      await (
        await local()
      ).query("insert into storage.objects values($1,$2)", [bucket, path]);
    } else {
      const { error } = await service()
        .storage.from(bucket)
        .upload(path, body, {
          contentType: video ? "video/mp4" : "image/jpeg",
          upsert: false,
        });
      if (error) throw new Problem("Depolama yüklemesi başarısız.");
    }
    return { path };
  });
}
export async function GET(req: Request) {
  return handle(req, async () => {
    const q = new URL(req.url).searchParams,
      bucket = buckets.parse(q.get("bucket")),
      path = q.get("path") || "";
    if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|mp4)$/.test(path))
      throw new Problem("Dosya erişimi reddedildi.");
    const id = await actor();
    if (id) {
      if (!(await rpc(id, "access", { bucket, path })))
        throw new Problem("Dosya erişimi reddedildi.");
    } else if (bucket === "market-media") {
      let allowed = false;
      if (demo) {
        const res = await (
          await local()
        ).query(
          "select 1 from listings where active and not hidden and $1 = any(media) limit 1",
          [path],
        );
        allowed = res.rows.length > 0;
      } else {
        const { data } = await service()
          .from("listings")
          .select("id")
          .eq("active", true)
          .eq("hidden", false)
          .contains("media", [path])
          .limit(1);
        allowed = !!(data && data.length > 0);
      }
      if (!allowed) throw new Problem("Dosya erişimi reddedildi.");
    } else {
      throw new Problem("Önce giriş yapın.");
    }
    const body = await download(bucket, path);
    const headers: Record<string, string> = {
      "Content-Type": path.endsWith(".mp4") ? "video/mp4" : "image/jpeg",
      "Cache-Control": "private, no-store",
      "Accept-Ranges": "bytes",
    };
    const range = req.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
    if (range) {
      const start = Number(range[1]),
        end = Math.min(Number(range[2] || body.length - 1), body.length - 1);
      if (start > end) return new Response(null, { status: 416 });
      headers["Content-Range"] =
        "bytes " + start + "-" + end + "/" + body.length;
      return new Response(new Uint8Array(body.subarray(start, end + 1)), {
        status: 206,
        headers,
      });
    }
    return new Response(new Uint8Array(body), { headers });
  });
}
