import { test, after } from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
const db = await database();
after(() => db.close());
const id = (n) => "10000000-0000-4000-8000-00000000000" + n;
async function call(n, action, data = {}) {
  return (
    await db.query("select public.market($1,$2,$3) result", [
      n ? id(n) : null,
      action,
      JSON.stringify(data),
    ])
  ).rows[0].result;
}
const state = await call(1, "state"),
  [sony, bike, camera] = state.items;
test("Sepet, yeni özellikler ve erişim sınırı", async () => {
  assert.equal(sony.brand, "Sony");
  await assert.rejects(call(1, "cart", { listing: sony.id }));
  await assert.rejects(call(5, "cart", { listing: sony.id }));
  await call(2, "cart", { listing: sony.id });
  await call(2, "cart", { listing: sony.id });
  assert.deepEqual((await call(2, "state")).cart, [sony.id]);
  assert.deepEqual((await call(4, "state")).cart, []);
  await call(2, "cart", { listing: sony.id, remove: true });
  assert.deepEqual((await call(2, "state")).cart, []);
  const path = id(4) + "/test.jpg";
  await db.query("insert into storage.objects values('market-media',$1)", [
    path,
  ]);
  const item = await call(4, "publish", {
    title: "Örnek tişört",
    category: "Giyim",
    description: "Yeni tişört",
    brand: "Demo",
    model: "Spor",
    product_type: "Tişört",
    size: "M",
    color: "Yeşil",
    sale: 230,
    condition: 10,
    media: [path],
  });
  assert.equal(item.size, "M");
  await call(4, "profile", {
    nickname: "yeni_uye",
    bio: "Örnek",
    avatar: path,
  });
  assert.equal((await call(4, "me")).nickname, "yeni_uye");
  await assert.rejects(call(3, "profile", { nickname: "YENI_UYE" }));
  await assert.rejects(call(3, "profile", { nickname: "aa345", avatar: path }));
});
test("Ürün soru-cevap ve bağımsız satıcı yorumu", async () => {
  await call(2, "comment", { listing: camera.id, body: "Çanta var mı?" });
  const question = (await call(3, "state")).comments.find(
    (x) => x.listing === camera.id,
  );
  await assert.rejects(call(4, "reply", { id: question.id, body: "Hayır" }));
  await call(3, "reply", { id: question.id, body: "Evet" });
  await assert.rejects(
    call(3, "comment", { seller: id(3), body: "Test", stars: 5 }),
  );
  await call(2, "comment", { seller: id(3), stars: 3, body: "İyi" });
  await call(2, "comment", { seller: id(3), stars: 4, body: "Çok iyi" });
  const rows = (await call(2, "state")).comments;
  assert.equal(rows.find((x) => x.id === question.id).reply, "Evet");
  assert.equal(rows.filter((x) => x.seller === id(3)).length, 1);
  assert.equal(rows.find((x) => x.seller === id(3)).stars, 4);
  await assert.rejects(call(4, "removeComment", { id: question.id }));
  await call(2, "removeComment", { id: question.id });
});
test("Yetkili moderasyon, hesap kısıtı ve kayıtlar", async () => {
  await assert.rejects(call(2, "dashboard"));
  await assert.rejects(call(2, "hide", { id: camera.id, note: "test" }));
  await call(1, "hide", { id: camera.id, note: "İnceleme" });
  await assert.rejects(
    call(2, "checkout", {
      listing: camera.id,
      kind: "sale",
      method: "card",
      place: "Öğrenci Merkezi",
    }),
  );
  await call(1, "show", { id: camera.id, note: "Uygun" });
  await assert.rejects(call(1, "suspend", { id: id(1), note: "test" }));
  await call(1, "suspend", { id: id(4), note: "Deneme" });
  await assert.rejects(call(4, "state"));
  await call(1, "restore", { id: id(4), note: "Onaylandı" });
  assert.equal((await call(4, "me")).suspended, false);
  assert.equal((await call(1, "dashboard")).log.length, 4);
});
test("Kitle sayımı ve iznin geri alınması", async () => {
  const data = { visitor: "test", page: "Ürün", device: "Mobil" };
  await call(null, "visit", data);
  await call(null, "visit", data);
  assert.deepEqual((await call(1, "dashboard")).analytics, {
    hits: 2,
    mobile: 2,
    unique: 1,
  });
  await call(null, "forget", data);
  assert.equal((await call(1, "dashboard")).analytics.hits, 0);
});
test("İtiraz ödemeyi durdurur, yönetici iptal eder", async () => {
  const o = await call(4, "checkout", {
    listing: camera.id,
    kind: "sale",
    method: "transfer",
    place: "Öğrenci Merkezi",
  });
  await call(4, "pay", o);
  await call(3, "deliver", o);
  await call(4, "issue", { id: o.id, body: "Ürünün ekranı kırık" });
  await assert.rejects(call(4, "finish", o));
  await assert.rejects(call(4, "refund", { id: o.id, note: "Onay" }));
  await call(1, "refund", { id: o.id, note: "Satış iptal edildi" });
  assert.equal((await call(4, "state")).orders[0].status, "Iptal");
  assert.equal(Number((await call(3, "me")).balance), 0);
});
