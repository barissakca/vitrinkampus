import test from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
import { readFileSync } from "node:fs";
import {
  campus,
  universities,
  rootDomain,
  universityText,
} from "../src/lib/universities.ts";

test("Üniversite dizini ve öğrenci alt alan adları", () => {
  assert.ok(Object.keys(universities).length >= 200);
  assert.ok(universityText("yildiz.edu.tr").includes("ytu"));
  assert.equal(campus("ogr.itu.edu.tr"), "İstanbul Teknik Üniversitesi");
  assert.equal(rootDomain("ogr.odtu.edu.tr"), "metu.edu.tr");
  assert.equal(rootDomain("unlisted.edu.tr"), "unlisted.edu.tr");
});
test("Arama, fiyat takibi, talep önerileri ve moderasyon hesaplara göre ayrılır", async (t) => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(readFileSync("migrations/007_discovery.sql", "utf8"));
  const user = (n) => "10000000-0000-4000-8000-00000000000" + n;
  const call = async (n, a = "state", d = {}) =>
    (
      await db.query("select discovery($1,$2,$3) result", [
        user(n),
        a,
        JSON.stringify(d),
      ])
    ).rows[0].result;
  const item = (await call(1)).items.find((x) => x.owner === user(2) && x.rent);
  const listing = item.id;
  await call(3, "saveSearch", {
    label: "Bisiklet",
    filters: { q: "bisiklet" },
  });
  assert.equal((await call(1)).searches.length, 0);
  const search = (await call(3)).searches[0];
  await call(2, "forgetSearch", { id: search.id });
  assert.equal((await call(3)).searches.length, 1);
  await call(3, "favorite", { listing });
  assert.equal((await call(3)).watches[listing].rent, item.rent);
  await call(2, "editListing", {
    ...item,
    listing,
    rent: item.rent - 5,
    details: { campus: "Merkez", points: ["Öğrenci Merkezi"] },
  });
  assert.equal((await call(3)).watches[listing].rent, item.rent);
  assert.equal(
    (await call(3)).items.find((x) => x.id === listing).details.campus,
    "Merkez",
  );
  await call(3, "watch", { listing, muted: true });
  assert.ok((await call(3)).watches[listing].muted);
  await call(3, "readNotices", { tokens: ["test", "test"] });
  assert.deepEqual((await call(3)).reads, ["test"]);
  assert.deepEqual((await call(2)).reads, []);
  await assert.rejects(
    db.query("select market($1,'checkout',$2)", [
      user(3),
      JSON.stringify({
        listing,
        kind: "rent",
        starts: "2030-01-01",
        ends: "2030-01-02",
        place: "Yemekhane Girişi",
        method: "card",
      }),
    ]),
    /teslim noktalarından/,
  );
  await call(3, "want", {
    category: item.category,
    campus: "Merkez",
    budget: 250,
    title: "Arıyorum",
  });
  const id = (await call(2)).wanted[0].id;
  await assert.rejects(call(1, "suggest", { id, listing }));
  await call(2, "suggest", { id, listing });
  assert.deepEqual((await call(3)).wanted[0].suggestions, [listing]);
  assert.deepEqual((await call(4)).wanted[0].suggestions, []);
  await call(3, "closeWant", { id });
  assert.equal((await call(2)).wanted.length, 0);
  await assert.rejects(call(2, "reportListing", { listing, reason: "Diğer" }));
  await call(3, "reportListing", { listing, reason: "Diğer" });
  await assert.rejects(call(3, "reportListing", { listing, reason: "Diğer" }));
  const report = (await call(1, "dashboard")).reports[0];
  const decision = {
    id: report.id,
    hide: true,
    note: "Yanlış kategori kontrol edildi.",
  };
  await assert.rejects(call(3, "resolveReport", decision));
  await call(1, "resolveReport", decision);
  assert.ok((await call(1, "dashboard")).reports[0].decision);
  assert.ok(!(await call(4)).items.some((x) => x.id === listing));
});
