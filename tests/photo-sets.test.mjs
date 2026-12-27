import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { photoSheet, photoList } from "../src/server/photo-sets.ts";
import { photoKey } from "../src/app/ilan-ver/draft.ts";

test("1–8 fotoğrafın tamamı tek panoya sığar", async () => {
  const photos = await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      sharp({
        create: {
          width: i % 2 ? 80 : 110,
          height: 90,
          channels: 3,
          background: { r: 20 + i * 26, g: 10, b: 10 },
        },
      })
        .jpeg()
        .toBuffer(),
    ),
  );
  for (let n = 1; n <= 8; n++) {
    const sheet = await photoSheet(photos.slice(0, n));
    assert.ok(sheet.length <= 2700000);
    const seen = new Set();
    const pixels = await sharp(sheet).raw().toBuffer();
    for (let k = 0; k < pixels.length; k += 3) {
      if (pixels[k + 1] > 20 || pixels[k + 2] > 20) continue;
      const i = Math.round((pixels[k] - 20) / 26);
      if (Math.abs(20 + i * 26 - pixels[k]) < 4) seen.add(i);
    }
    for (let i = 0; i < n; i++) assert.ok(seen.has(i), n + " / " + i);
  }
});
test("Video ve sıralama analizi değiştirmez, fotoğraf eklemek değiştirir", () => {
  assert.equal(
    photoKey(["a.jpg", "b.jpg"]),
    photoKey(["b.jpg", "a.jpg", "x.mp4"]),
  );
  assert.notEqual(photoKey(["a.jpg"]), photoKey(["a.jpg", "b.jpg"]));
  const p =
    "10000000-0000-4000-8000-000000000004/10000000-0000-4000-8000-000000000005.jpg";
  assert.ok(photoList.safeParse([p]).success);
  for (const values of [
    [],
    [p, p],
    [p.replace(".jpg", ".mp4")],
    Array.from({ length: 9 }, (_, i) => p.replace("5.jpg", i + ".jpg")),
  ])
    assert.equal(photoList.safeParse(values).success, false);
});
