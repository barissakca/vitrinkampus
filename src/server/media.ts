import { demo, files, Problem, service } from "./core";
import sharp from "sharp";
export async function download(bucket: string, path: string) {
  if (demo) {
    const data = files.get(bucket + "/" + path);
    if (!data) throw new Problem("Dosya bulunamadı.");
    return data;
  }
  const { data, error } = await service().storage.from(bucket).download(path);
  if (error) throw new Problem("Dosya indirilemedi.");
  return Buffer.from(await data.arrayBuffer());
}
export async function photo(b: Buffer) {
  try {
    const img = sharp(b, { limitInputPixels: 32000000 });
    if (!["jpeg", "png", "webp"].includes((await img.metadata()).format || ""))
      throw Error();
    return await img
      .rotate()
      .resize({
        width: 1800,
        height: 1800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new Problem("Geçerli bir JPEG, PNG veya WebP yükleyin.");
  }
}
export function shortMp4(b: Buffer) {
  if (b.toString("ascii", 4, 8) !== "ftyp") return false;
  for (let i = 0; i + 8 <= b.length;) {
    const len = b.readUInt32BE(i);
    if (len < 8 || i + len > b.length) return false;
    if (b.toString("ascii", i + 4, i + 8) === "moov") {
      const j = b.indexOf("mvhd", i + 8);
      if (j < 0 || j + 36 > i + len) return false;
      const v = b[j + 4],
        scale = b.readUInt32BE(j + (v === 1 ? 24 : 16));
      const duration =
        (v === 1 ? Number(b.readBigUInt64BE(j + 28)) : b.readUInt32BE(j + 20)) /
        scale;
      return duration > 0 && duration <= 60;
    }
    i += len;
  }
  return false;
}
