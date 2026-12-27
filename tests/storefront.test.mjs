import { test } from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
import { readFileSync } from "node:fs";
test("Vitrin güncellemesi, sahiplik, kapak, yarım yıldız ve işlem rozetleri", async (t) => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(readFileSync("migrations/005_storefront.sql", "utf8"));
  const id = (n) => "10000000-0000-4000-8000-00000000000" + n;
  const run = async (n, a, d = {}) =>
    (
      await db.query("select public.market($1,$2,$3) result", [
        id(n),
        a,
        JSON.stringify(d),
      ])
    ).rows[0].result;
  const state = () => run(2, "state");
  const [bike, guitar] = (await state()).items.filter((x) => x.owner === id(2));
  const key = { listing: bike.id };
  const path = id(2) + "/test.jpg";
  await db.query("insert into storage.objects values('market-media',$1)", [
    path,
  ]);
  await run(2, "banner", { banner: path });
  assert.equal((await run(2, "me")).banner, path);
  await assert.rejects(run(1, "banner", { banner: path }));
  for (const a of [
    "archive",
    "markSold",
    "deleteListing",
    "relist",
    "editListing",
  ])
    await assert.rejects(run(1, a, key));
  await assert.rejects(
    run(2, "editListing", { ...bike, ...key, media: ["/0.webp"] }),
  );
  await run(2, "editListing", {
    ...bike,
    ...key,
    title: "Yeni başlık",
    rent: 300,
  });
  assert.equal((await state()).items.find((x) => x.id === bike.id).rent, 300);
  await run(2, "archive", key);
  assert(!(await state()).items.find((x) => x.id === bike.id).active);
  await run(2, "relist", key);
  await run(2, "markSold", key);
  assert((await state()).items.find((x) => x.id === bike.id).sold);
  await run(2, "relist", key);
  const review = { seller: id(2), body: "Başarılı" };
  for (const stars of [0, 3.25, 5.5])
    await assert.rejects(run(1, "comment", { ...review, stars }));
  for (const stars of [0.5, 5, 3.5])
    await run(1, "comment", { ...review, stars });
  await run(1, "comment", { ...key, body: "Bisiklet sorusu" });
  const badges = async () =>
    (await state()).comments.filter((c) => c.author === id(1));
  assert(!(await badges()).some((c) => c.rented || c.purchased));
  await db.query(
    "insert into orders(listing,buyer,seller,kind,starts,ends,method,place,total,status) values ($1,$2,$3,'rent',current_date,current_date,'card','Merkez Kütüphane Önü',300,'Tamamlandi'),($4,$2,$3,'sale',null,null,'card','Merkez Kütüphane Önü',2000,'Tamamlandi')",
    [bike.id, id(1), id(2), guitar.id],
  );
  const user = (await badges()).find((c) => c.seller === id(2)),
    product = (await badges()).find((c) => c.listing === bike.id);
  assert.equal(user.stars, 3.5);
  assert(user.rented && user.purchased);
  assert(product.rented && !product.purchased);
  await run(2, "deleteListing", key);
  await assert.rejects(run(2, "relist", key));
  assert((await run(1, "state")).orders.some((o) => o.listing === bike.id));
});
