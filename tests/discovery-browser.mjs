import { chromium } from "playwright-core";
import { database } from "./db.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3000",
  db = await database(),
  browser = await chromium.launch({ channel: "chrome", headless: true });
const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
const user = (n) => "10000000-0000-4000-8000-00000000000" + n;
let actor = user(2);
const rpc = async (a, d = {}) =>
  (
    await db.query(
      "select " + (a === "me" ? "market" : "discovery") + "($1,$2,$3) result",
      [actor, a, JSON.stringify(d)],
    )
  ).rows[0].result;
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(12000);
try {
  const live = await p.request.get(base + "/api/market", {
    headers: { cookie: "vk-demo=2" },
  });
  const state = await live.json();
  assert.ok(state.demo && state.searches);
  await db.exec(readFileSync("src/server/popular.sql", "utf8"));
  await db.exec(readFileSync("src/server/discovery-demo.sql", "utf8"));
  await p.route("**/api/market", async (r) => {
    const d = r.request().postDataJSON();
    await r.fulfill({
      json: d
        ? await rpc(d.action, d)
        : {
            ...(await rpc("state")),
            me: await rpc("me"),
            team: [],
            demo: true,
            ai: false,
          },
    });
  });
  const go = async (path) => {
    await p.goto(base + path);
    await p.locator(".vkBell").waitFor();
  };
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  const size = async (w) => {
    await p.setViewportSize({ width: w, height: 860 });
    await p.waitForTimeout(280);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow " + w + " " + p.url(),
    );
  };
  await go("/");
  await p.locator(".cookieActions button").first().click();
  assert.ok((await p.locator(".vkUni option").count()) > 200);
  await p.locator(".vkUni input").fill("odtu");
  await p.locator(".vkMatches button").first().click();
  assert.equal(await p.locator(".vkUni select").inputValue(), "metu.edu.tr");
  await button("Kiralık").click();
  const dates = p.locator('.filters input[type="date"]');
  await dates.first().fill("2030-01-01");
  await dates.last().fill("2030-01-03");
  await p.getByText("3 gün · 1.350 ₺").first().waitFor();
  await p.screenshot({ path: "test-results/discovery-rail.png" });
  await p.locator(".card .item").first().click();
  await p
    .getByRole("button", { name: /Kirala/ })
    .first()
    .click();
  await p.locator("dialog").getByText(/1.350/).first().waitFor();
  await go("/?mode=2&start=2030-01-01&end=2030-01-03&domain=metu.edu.tr");
  await button("Aramayı kaydet").click();
  await p.locator("dialog input").fill("Fotoğraf");
  await button("Kaydet").click();
  await p.locator("dialog").waitFor({ state: "detached" });
  await button("Bildirimler").click();
  await p
    .locator("dialog a")
    .getByText("Fotoğraf")
    .or(p.locator("dialog a").filter({ hasText: "Fotoğraf" }))
    .first()
    .waitFor();
  await p.keyboard.press("Escape");
  await go("/?category=Kitap&course=MAT101");
  await p.locator(".card").first().waitFor();
  assert.equal(await p.locator(".card").count(), 1);
  await p.locator(".card a").first().click();
  await button("İlanı bildir").click();
  await button("Bildirimi gönder").click();
  await button("İncelemeye bildirildi").waitFor();
  await go("/urun/20000000-0000-4000-8000-000000000000");
  await p.locator(".vkRelated .card").first().waitFor();
  await go("/araniyor");
  await button("Talep oluştur").click();
  await p.locator('[name="title"]').fill("Kulaklık arıyorum");
  await p.locator('[name="category"]').selectOption("Elektronik");
  await p.locator('[name="campus"]').fill("Güney Kampüs");
  await p.locator('[name="budget"]').fill("5000");
  await button("Talebi yayımla").click();
  await p.locator(".vkBoard article").waitFor();
  actor = user(1);
  await go("/araniyor");
  await p.locator('[name="listing"]').selectOption({ index: 1 });
  await button("İlanımı öner").click();
  await p.getByText(/Önerdin/).waitFor();
  await size(375);
  actor = user(2);
  await go("/");
  await p.locator(".vkBell b").waitFor();
  await size(375);
  await size(320);
  await size(768);
  await go("/ilan-ver");
  await p.locator('select[name="category"]').selectOption("Kitap");
  await p.getByPlaceholder("10 veya 13 hane").waitFor();
  await size(375);
  const product = (await rpc("state")).items.find((x) =>
    x.title.includes("Fujifilm"),
  );
  await rpc("favorite", { listing: product.id });
  await db.query("update listings set rent=350, created_at=now() where id=$1", [
    product.id,
  ]);
  await go("/favorilerim");
  await button("Bildirimler").click();
  await p.getByText(/Günlük kira düştü/).waitFor();
  await p.getByText(/Yeni ilan · Fotoğraf/).waitFor();
  await p.getByText(/Tümünü okundu/).click();
  await p.locator(".vkBell b").waitFor({ state: "detached" });
  await p.keyboard.press("Escape");
  await button("Fiyat takibi açık").first().click();
  await button("Fiyat takibi kapalı").waitFor();
  const order = (
    await db.query("select market($1,'checkout',$2) result", [
      user(2),
      JSON.stringify({
        listing: product.id,
        kind: "rent",
        starts: "2030-01-03",
        ends: "2030-01-05",
        place: "Öğrenci Merkezi",
        method: "card",
      }),
    ])
  ).rows[0].result;
  await db.query("select market($1,'pay',$2)", [
    user(2),
    JSON.stringify({ id: order.id }),
  ]);
  await go("/?mode=2&start=2030-01-01&end=2030-01-03&domain=metu.edu.tr");
  assert.equal(
    await p.locator(".card").filter({ hasText: "Fujifilm" }).count(),
    0,
  );
  assert.equal(await p.locator(".card").count(), 1);
  await go("/?mode=2&start=2030-01-01&end=2030-01-02&domain=metu.edu.tr");
  assert.equal(
    await p.locator(".card").filter({ hasText: "Fujifilm" }).count(),
    1,
  );
  assert.deepEqual(errors, []);
  console.log("Discovery browser OK");
} finally {
  await browser.close();
  await db.close();
}
