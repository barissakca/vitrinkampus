import { chromium } from "playwright-core";
import { database } from "./db.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const db = await database();
const base = "http://127.0.0.1:3000";
const p = await browser.newPage({ viewport: { width: 1380, height: 900 } });
p.setDefaultTimeout(12000);
const id = (n) => "10000000-0000-4000-8000-00000000000" + n;
let actor = id(1);
const rpc = async (a, d = {}) =>
  (
    await db.query("select public.market($1,$2,$3) result", [
      actor,
      a,
      JSON.stringify(d),
    ])
  ).rows[0].result;
const shot = async (n) => {
  await p.waitForTimeout(400);
  await p.screenshot({ path: "test-results/" + n + ".png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
};
try {
  const res = await p.request.get(base + "/api/market", {
    headers: { cookie: "vk-demo=2" },
  });
  assert(res.ok());
  assert((await res.json()).demo);
  await p.route("**/api/market", async (r) => {
    const data = r.request().postDataJSON();
    if (data?.action === "payBasket") {
      const json = (
        await db.query("select pay_basket($1,$2) result", [
          actor,
          JSON.stringify(data),
        ])
      ).rows[0].result;
      return r.fulfill({ json });
    }
    const json = data
      ? await rpc(data.action, data)
      : {
          ...(await rpc("state")),
          me: await rpc("me"),
          demo: true,
          ai: false,
          team: [],
        };
    return r.fulfill({ json });
  });
  await p.route("**/api/media*", async (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({
        body: readFileSync("public/2.webp"),
        contentType: "image/webp",
      });
    const path = id(2) + "/" + crypto.randomUUID() + ".jpg";
    await db.query("insert into storage.objects values('market-media',$1)", [
      path,
    ]);
    return r.fulfill({ json: { path } });
  });
  p.on("pageerror", (e) => console.log(e.message.slice(0, 150)));
  p.on("dialog", (d) => d.accept());
  const items = (await rpc("state")).items.filter((x) => x.owner === id(2));
  for (const x of items) await rpc("cart", { listing: x.id });
  await p.goto(base + "/satici/" + id(2));
  await p.locator(".cookieActions button").first().click();
  await p.locator(".sellerHeader").waitFor();
  assert.equal(await p.locator(".categories button").count(), 3);
  await p.locator('.pickStars input[value="3.5"]').check();
  await p.locator(".discussion textarea").fill("Çok yardımcı oldu");
  await p.locator(".discussion form button").first().click();
  await p.getByText("Çok yardımcı oldu").first().waitFor();
  await shot("vk-rating");
  await p.locator(".cartIcon").click();
  await p.waitForURL("**/sepetim");
  await p.locator(".basket article").nth(1).waitFor();
  await p.locator(".basket article input").first().uncheck();
  await shot("vk-cart");
  await p.locator(".basket aside button").first().click();
  await p.locator(".basket aside .outline").click();
  await p.locator(".basketTools button").first().click();
  await p.locator('[aria-label="Favorilerden çıkar"]').first().waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  await shot("vk-cart-mobile");
  await p.locator(".basketTools button").nth(3).click();
  await p.locator(".basket article").nth(1).waitFor({ state: "detached" });
  await p.locator(".basket a[href='/favorilerim']").click();
  await p.locator(".card").first().waitFor();
  actor = id(2);
  await p.goto(base + "/hesabim");
  const first = p.locator(".myProduct").first();
  await p.locator(".myCategories button").nth(2).click();
  assert.equal(await p.locator(".myProduct").count(), 1);
  await p.locator(".myCategories button").first().click();
  await first.locator("summary").click();
  await shot("vk-owner");
  await first.locator("a[href*='duzenle']").click();
  await p.locator("input[name=title]").fill("Kampüs bisikleti");
  await p.locator("form.editor button[type=submit]").click();
  await p.waitForURL("**/hesabim");
  await first.getByText("Kampüs bisikleti").waitFor();
  await first.locator("summary").click();
  await first.getByText("Yayından kaldır").click();
  await first.getByText("Yeniden yayınla").click();
  await first.getByText("Satıldı olarak işaretle").click();
  await first.locator(".listingState").filter({ hasText: "Satıldı" }).waitFor();
  await first.getByText("İlanı sil").click();
  await p.locator(".myProduct").nth(1).waitFor({ state: "detached" });
  await p.locator(".changeCover").click();
  await p
    .locator(".coverEditor input[type=file]")
    .setInputFiles("public/2.webp");
  await p.locator(".myBanner.hasCover").waitFor();
  await shot("vk-cover");
  await p.goto(base + "/ilan-ver");
  await p
    .locator("form.editor input[type=file]")
    .setInputFiles("public/8.webp");
  await p.locator(".removeFile").waitFor();
  const cat = p.locator("select[name=category]"),
    sub = p.locator("select[name=subcategory]");
  await cat.selectOption("Giyim");
  await sub.selectOption("Kadın Pantolon");
  await cat.selectOption("Elektronik");
  assert.equal(await sub.inputValue(), "");
  assert.equal(await sub.locator('option[value="Kadın Pantolon"]').count(), 0);
  await cat.selectOption("Giyim");
  await sub.selectOption("Erkek Ayakkabı");
  await p.locator("input[name=title]").fill("Beyaz spor ayakkabım");
  await p
    .locator("textarea[name=description]")
    .fill("Yeni gibi, kutusu duruyor.");
  await p.locator('input[name=condition][value="9"]').check();
  await p.locator("input[name=sale]").fill("800");
  await p.locator("input[name=rent]").fill("50");
  await p.locator("form.editor button[type=submit]").click();
  await p.waitForURL("**/urun/*");
  await p.locator(".popularCategories a").first().click();
  await p
    .locator(".card")
    .filter({ hasText: "Beyaz spor ayakkabım" })
    .waitFor();
  console.log("Subcategory publish OK");

  await p.setViewportSize({ width: 1380, height: 960 });
  await p.goto(base);
  await p.locator(".card").first().waitFor();
  await shot("cobalt");
  await p.locator(".switchMode").click();
  await shot("cobalt-dark");
  await p.locator(".switchMode").click();
  for (const i of [0, 2, 6])
    await rpc("cart", { listing: "20000000-0000-4000-8000-00000000000" + i });
  await p.goto(base + "/sepetim");
  await p.locator(".basketModes [data-kind=rent]").first().click();
  for (const [i, calendar] of (await p.locator(".calendar").all()).entries()) {
    const days = calendar.locator(".dates button:enabled");
    await days.first().click();
    await days.first().click();
    await calendar
      .locator("xpath=ancestor::section[1]")
      .locator("select")
      .selectOption({ index: i + 1 });
  }
  await shot("cobalt-payment");
  await p.locator(".basket aside .orange").click();
  await shot("cobalt-confirm");
  await p.locator(".basket aside .orange").click();
  await p.locator(".basketEmpty").waitFor();
  const orders = (await rpc("state")).orders.filter((o) => o.buyer === actor);
  assert.equal(orders.length, 3);
  assert.equal(new Set(orders.map((x) => x.place)).size, 3);
  assert.equal(new Set(orders.map((x) => x.payment_id)).size, 1);
  await p.route("**/api/market", (r) =>
    r.fulfill({
      json: {
        demo: false,
        me: null,
        items: [],
        comments: [],
        sellers: [],
        favorites: [],
        busy: [],
        orders: [],
        messages: [],
        team: [],
        cart: [],
      },
    }),
  );
  await p.route("**/api/auth", (r) => r.fulfill({ json: { sent: true } }));
  await p.goto(base);
  await p.locator(".login").click();
  await p.getByText("Yeni misin? Hesap oluştur").click();
  await p.locator("dialog input[name=email]").fill("ogrenci@ogr.itu.edu.tr");
  await p.locator("dialog input[name=terms]").check();
  await p.locator("dialog form .orange").click();
  await p.locator(".otpForm input").waitFor();
  await shot("cobalt-otp");
  console.log("OK");
} finally {
  await browser.close();
  await db.close();
}
