import { test } from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
import { readFileSync } from "node:fs";
import { acceptsMail } from "../src/server/university.ts";
import { edu } from "../src/lib/common.ts";
test("E-posta biçimi ve MX denetimi, geçersiz ve boş posta kayıtları", async () => {
  for (const value of [
    "a@random.edu.tr.fake",
    "fake@gmail.com",
    "x@edu.tr",
    "a..b@itu.edu.tr",
  ])
    assert(!edu(value));
  assert(edu("name@ogr.anadolu.edu.tr"));
  for (const lookup of [
    async () => [],
    async () => [{ exchange: "." }],
    async () => {
      throw Error("DNS");
    },
  ])
    assert.equal(await acceptsMail("random.edu.tr", lookup), false);
  assert(
    await acceptsMail("anadolu.edu.tr", async () => [
      { exchange: "mx.example" },
    ]),
  );
});
test("Toplu ödeme fiyatı ve tarihleri doğrular, hata halinde tamamını geri alır", async (t) => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(readFileSync("migrations/006_basket.sql", "utf8"));
  const user = (n) => "10000000-0000-4000-8000-00000000000" + n;
  const id = (n) => "20000000-0000-4000-8000-00000000000" + n;
  const call = async (n, a, d = {}) =>
    (
      await db.query("select market($1,$2,$3) result", [
        user(n),
        a,
        JSON.stringify(d),
      ])
    ).rows[0].result;
  for (const n of [1, 3, 5, 6]) await call(1, "cart", { listing: id(n) });
  const items = [
    {
      listing: id(1),
      kind: "rent",
      place: "Öğrenci Merkezi",
      starts: "2099-03-01",
      ends: "2099-03-02",
      cents: 24000,
    },
    {
      listing: id(3),
      kind: "sale",
      place: "Merkez Kütüphane Önü",
      cents: 75000,
    },
    {
      listing: id(6),
      kind: "rent",
      place: "Yemekhane Girişi",
      starts: "2099-05-01",
      ends: "2099-05-03",
      cents: 45000,
    },
  ];
  const payment = crypto.randomUUID();
  const pay = async (rows, n = 1) =>
    (
      await db.query("select public.pay_basket($1,$2) result", [
        user(n),
        JSON.stringify({ items: rows, payment, method: "card" }),
      ])
    ).rows[0].result;
  await assert.rejects(pay(items, 4));
  await assert.rejects(pay([items[0], items[0]]));
  await assert.rejects(
    pay([...items.slice(0, 2), { ...items[2], cents: 1 }]),
    /Fiyat/,
  );
  assert.equal((await call(1, "state")).orders.length, 0);
  assert.equal((await call(1, "state")).cart.length, 4);
  const result = await pay(items);
  assert.equal(result.total, 1440);
  assert.equal(result.orders.length, 3);
  const state = await call(1, "state");
  assert.deepEqual(state.cart, [id(5)]);
  for (const x of items)
    assert(
      state.orders.some(
        (o) =>
          o.listing === x.listing &&
          o.payment_id === payment &&
          o.place === x.place &&
          o.status === "Havuzda_Guvenli" &&
          o.starts === (x.starts || null),
      ),
    );
  await assert.rejects(pay(items));
  for (const n of [5, 6]) await call(2, "cart", { listing: id(n) });
  await assert.rejects(
    pay(
      [
        {
          listing: id(5),
          kind: "sale",
          place: "Öğrenci Merkezi",
          cents: 1540000,
        },
        items[2],
      ],
      2,
    ),
    /dolu/,
  );
  assert.equal(
    (await call(2, "state")).orders.filter((o) => o.buyer === user(2)).length,
    0,
  );
  assert.equal(
    (await db.query("select * from basket_payments")).rows.length,
    1,
  );
});
