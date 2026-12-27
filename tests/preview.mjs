import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const p = await browser.newPage({ viewport: { width: 1440, height: 1030 } });
p.setDefaultTimeout(12000);
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "test-results/" + name + ".png" });
};
const click = async (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const viewport = async (w) => {
  await p.setViewportSize({ width: w, height: w < 700 ? 844 : 1030 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "overflow " + w,
  );
};
p.on("pageerror", (e) => console.error(e.message));
try {
  const d = await (await p.request.get(origin + "/api/market")).json();
  console.log({
    demo: d.demo,
    count: d.items?.length,
    brand: d.items?.[0]?.brand,
    error: d.error,
  });
  assert.equal(d.demo, true);
  await p.goto(origin);
  await p.locator(".card").first().waitFor();
  await p.locator(".cookieBar").waitFor();
  assert.ok(
    !(await p.context().cookies()).some((c) => c.name === "vk-audience"),
  );
  await shot("new-home");
  await click("Çerezleri reddet");
  await p.locator(".cookieBar").waitFor({ state: "hidden" });
  assert.ok(
    !(await p.context().cookies()).some((c) => c.name === "vk-audience"),
  );
  await p
    .locator(".filterRail")
    .getByLabel("Marka", { exact: true })
    .selectOption("Sony");
  assert.equal(await p.locator(".card").count(), 1);
  await click("Temizle");
  await viewport(390);
  await shot("new-mobile");
  await p
    .getByText("Sony WH-1000XM4 Kulaklık", { exact: true })
    .first()
    .click();
  await p.locator(".protection").waitFor();
  await shot("new-product-mobile");
  await viewport(1440);
  await shot("new-product");
  await p.locator("a.sellerMini").first().click();
  await p.locator(".sellerHeader").waitFor();
  await shot("new-seller");
  await click("Giriş yap");
  await click("Deniz K. · Yönetici ve satıcı");
  await click("Hesabım");
  await click("Yönetici paneli");
  await p.getByText("Son 30 gün").waitFor();
  await click("Üyeler");
  await p.locator(".console details").first().waitFor();
  await shot("new-admin");
  await click("Kapat");
  await viewport(390);
  await shot("new-profile-mobile");
  await click("Çerez ayarları");
  await click("Tüm çerezleri kabul et");
  await p.locator(".cookieBar").waitFor({ state: "hidden" });
  assert.ok(
    (await p.context().cookies()).some((c) => c.name === "vk-audience"),
  );
  for (const page of [
    "sss",
    "kvkk",
    "hakkimizda",
    "kullanici-sozlesmesi",
    "cerezler",
    "ekip",
  ]) {
    await p.goto(origin + "/" + page);
    await p.locator("main h1").first().waitFor();
    await viewport(390);
    if (page === "sss") {
      await p.locator("summary").first().click();
      await shot("new-faq");
    }
  }
  await click("Çerez ayarları");
  await click("Çerezleri reddet");
  await p.locator(".cookieBar").waitFor({ state: "hidden" });
  assert.ok(
    !(await p.context().cookies()).some((c) => c.name === "vk-audience"),
  );
  // Intercept only this page's responses. No photos leave the browser in this check.
  await p.route("**/api/market", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const res = await route.fetch();
    await route.fulfill({
      response: res,
      json: { ...(await res.json()), ai: true },
    });
  });
  const path =
    "10000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000000.jpg";
  await p.route("**/api/media*", async (route) => {
    if (route.request().method() === "POST")
      await route.fulfill({ json: { path } });
    else
      await route.fulfill({ path: "public/2.webp", contentType: "image/webp" });
  });
  let calls = 0;
  await p.route("**/api/ai", async (route) => {
    calls++;
    await route.fulfill({
      json: {
        title: "Bilimsel hesap makinesi",
        analysis: "Model numarasını ve tuşların durumunu kontrol et.",
        brand: "Casio",
        model: "fx-82",
        product_type: "Hesap makinesi",
        size: "",
        color: "Siyah",
        category: "Elektronik",
        condition: 9,
        description: "Tahmini açıklama",
        sale: 450,
        rent: 20,
      },
    });
  });
  await p.goto(origin);
  await p.locator(".card").first().waitFor();
  await click("İlan ver");
  const dialog = p.locator("form.editor");
  await dialog.getByRole("checkbox").check();
  await dialog.locator("input[type=file]").setInputFiles("public/2.webp");
  await dialog.locator('input[value="Casio"]').waitFor();
  assert.equal(calls, 1);
  assert.equal(
    await dialog.getByLabel("Model", { exact: true }).inputValue(),
    "fx-82",
  );
  await dialog.getByLabel("Model", { exact: true }).fill("fx-82MS");
  assert.equal(
    await dialog.getByLabel("Model", { exact: true }).inputValue(),
    "fx-82MS",
  );
  await dialog.locator(".analysis").waitFor();
  console.log("QA + mock AI form OK");
} catch (e) {
  await shot("error");
  throw e;
} finally {
  await browser.close();
}
