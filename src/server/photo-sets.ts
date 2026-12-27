import sharp from "sharp";
import { z } from "zod";
export const photoPath = z
  .string()
  .regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.jpg$/);
export const photoList = z
  .array(photoPath)
  .min(1)
  .max(8)
  .refine((v) => new Set(v).size === v.length);

// One image input per pass keeps both readings within the model's input token budget.
export async function photoSheet(photos: Buffer[]) {
  if (!photos.length || photos.length > 8)
    throw new Error("Invalid photo count");
  const columns = Math.ceil(Math.sqrt(photos.length));
  const rows = Math.ceil(photos.length / columns);
  const side = columns === 1 ? 1440 : columns === 2 ? 1100 : 820;
  const gap = 12;
  const parts = [];
  for (const photo of photos) {
    parts.push(
      await sharp(photo)
        .resize(side, side, { fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer({ resolveWithObject: true }),
    );
  }
  const w = Math.max(...parts.map((p) => p.info.width)),
    h = Math.max(...parts.map((p) => p.info.height));
  const tiles = parts.map(({ data, info }, i) => ({
    input: data,
    left: (i % columns) * (w + gap) + Math.floor((w - info.width) / 2),
    top:
      Math.floor(i / columns) * (h + gap) + Math.floor((h - info.height) / 2),
  }));
  const width = columns * w + (columns - 1) * gap,
    height = rows * h + (rows - 1) * gap;
  const sheet = sharp({
    create: { width, height, channels: 3, background: "#ececec" },
  }).composite(tiles);
  for (const quality of [88, 72, 54, 36]) {
    const image = await sheet.clone().jpeg({ quality }).toBuffer();
    if (image.length <= 2700000) return image;
  }
  throw new Error("Image payload too large");
}
