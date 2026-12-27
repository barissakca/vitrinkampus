import { test, after } from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
import { validTC, edu, days } from "../src/lib/common.ts";
const db = await database();
after(() => db.close());
const id = (n) => "10000000-0000-4000-8000-00000000000" + n;
async function call(n, action, data = {}) {
  return (
    await db.query("select public.market($1,$2,$3) result", [
      id(n),
      action,
      JSON.stringify(data),
    ])
  ).rows[0].result;
}
const state = await call(1, "state"),
  [sony, bike, camera] = state.items;
const order = {
  listing: bike.id,
  kind: "rent",
  method: "card",
  place: "Öğrenci Merkezi",
  starts: "2099-04-10",
  ends: "2099-04-12",
};
test("Üniversite adresleri ve TCKN kontrol basamakları", async () => {
  assert.equal(validTC("10000000146"), true);
  for (const t of ["00000000000", "10000000145", "10000000124", "1234"])
    assert.equal(validTC(t), false);
  assert.equal(edu("ok@ogr.itu.edu.tr"), true);
  for (const e of [
    "abc@test.com",
    "a@x.edu.tr.com",
    "a@edu.tr",
    "a@@itu.edu.tr",
    "a@-x.edu.tr",
  ]) {
    assert.equal(edu(e), false);
    await assert.rejects(
      db.query(
        "insert into auth.users(id,email) values(gen_random_uuid(),$1)",
        [e],
      ),
      /edu.tr/,
    );
  }
  await assert.rejects(
    db.query("update auth.users set email=$1 where id=$2", [
      "a@foo.com",
      id(3),
    ]),
    /edu.tr/,
  );
});
test("Bekleyen veya e-posta onaysız hesap işlem yapamaz", async () => {
  for (const a of ["checkout", "publish", "message", "state"])
    await assert.rejects(call(5, a, order), /doğrulayın/);
  await db.query("insert into auth.users values($1,'new@itu.edu.tr',null)", [
    id(6),
  ]);
  await assert.rejects(call(6, "me"), /E-posta/);
  await assert.rejects(call(2, "queue"), /Yetkisiz/);
});
test("İstemci rolleri RPC çalıştıramaz veya bakiye değiştiremez", async () => {
  await db.exec("set role authenticated");
  try {
    await assert.rejects(call(1, "state"), /permission denied/);
    await assert.rejects(
      db.query("update profiles set balance=100"),
      /permission denied/,
    );
    assert.equal((await db.query("select * from orders")).rows.length, 0);
    await assert.rejects(
      db.query("select * from identities"),
      /permission denied/,
    );
  } finally {
    await db.exec("reset role");
  }
});
test("Ödeme sırasında uç gün çakışması, teslim, iade, tek ödeme ve puanlama", async () => {
  const first = await call(1, "checkout", order),
    second = await call(4, "checkout", { ...order, starts: order.ends });
  assert.equal(days(order.starts, order.ends), 3);
  assert.equal(first.total, 360);
  await call(1, "pay", first);
  await assert.rejects(call(4, "pay", second), /uygun değil/);
  await assert.rejects(call(3, "checkout", order), /dolu/);
  await assert.rejects(call(1, "deliver", first));
  await assert.rejects(call(2, "deliver", first));
  await call(4, "cancel", second);
  const path = id(2) + "/a.jpg",
    back = id(1) + "/b.jpg";
  await db.query(
    "insert into storage.objects values('order-proof',$1),('order-proof',$2)",
    [path, back],
  );
  await call(2, "deliver", { id: first.id, path });
  await assert.rejects(call(1, "finish", first));
  await call(1, "return", { id: first.id, path: back });
  assert.equal(await call(4, "access", { bucket: "order-proof", path }), false);
  await call(1, "finish", first);
  await assert.rejects(call(1, "finish", first));
  await call(1, "rate", { id: first.id, stars: 5 });
  await assert.rejects(call(1, "rate", { id: first.id, stars: 5 }));
  await call(2, "rate", { id: first.id, stars: 4 });
  assert.equal(Number((await call(2, "me")).balance), 360);
  assert.equal((await call(2, "me")).trust, 99);
});
test("Teklif fiyatı sunucudan alınır, hibrit satış ve kiralama çakışamaz", async () => {
  const offer = {
    listing: camera.id,
    recipient: id(3),
    kind: "rent",
    price: 220,
  };
  await call(2, "message", offer);
  const message = (await call(3, "state")).messages[0];
  await assert.rejects(call(2, "decide", { id: message.id, accept: true }));
  await call(3, "decide", { id: message.id, accept: true });
  const rental = await call(2, "checkout", {
    ...order,
    listing: camera.id,
    offer: message.id,
    total: 1,
  });
  assert.equal(rental.total, 660);
  const sale = await call(1, "checkout", {
    ...order,
    listing: camera.id,
    kind: "sale",
  });
  await call(2, "pay", rental);
  await assert.rejects(call(1, "pay", sale));
});
test("Satış, havale, kapanan ilan, satıcı ve alıcı yetkileri", async () => {
  const d = { ...order, listing: sony.id, kind: "sale", method: "transfer" };
  await assert.rejects(call(1, "checkout", d));
  const o = await call(2, "checkout", d);
  await call(2, "pay", o);
  await assert.rejects(call(4, "checkout", d));
  await call(1, "deliver", o);
  await assert.rejects(call(1, "finish", o));
  await call(2, "finish", o);
  assert.equal(Number((await call(1, "me")).balance), 4250);
});
test("Belgeyi yalnızca başvuruyu inceleyen yönetici okur, e-posta değişince hak düşer", async () => {
  const document = id(5) + "/card.jpg",
    bucket = "student-docs";
  await db.query("insert into storage.objects values($1,$2)", [
    bucket,
    document,
  ]);
  await call(5, "identity", {
    name: "Test K.",
    encrypted: "example",
    fingerprint: "example",
    document,
  });
  const [row] = await call(1, "queue");
  assert.equal(row.id, id(5));
  assert.equal(await call(2, "access", { bucket, path: document }), false);
  assert.equal(await call(1, "access", { bucket, path: document }), true);
  await assert.rejects(
    call(2, "review", { id: row.id, approve: true, submitted: row.submitted }),
  );
  await call(1, "review", {
    id: row.id,
    approve: true,
    submitted: row.submitted,
  });
  assert.equal((await call(5, "me")).status, "verified");
  assert.equal(await call(1, "access", { bucket, path: document }), false);
  await db.query(
    "update auth.users set email='student@uni.edu.tr' where id=$1",
    [id(5)],
  );
  assert.equal((await call(5, "me")).status, "pending_verification");
  await assert.rejects(call(5, "state"));
});
