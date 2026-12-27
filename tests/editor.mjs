import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const origin = "http://127.0.0.1:3000";
const p = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
const issues = [];
p.on("pageerror", (e) => issues.push(e.message));
p.setDefaultTimeout(30000);
p.on("framenavigated", (f) => console.log(f.url()));
const snap = async (name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({
    path: "test-results/editor-" + name + ".png",
    fullPage: true,
  });
};
const form = p.locator("form.editor");
const field = (name) => form.locator("[name=" + name + "]");
const size = async (width, height = 890) => {
  await p.setViewportSize({ width, height });
  const over = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  if (over > 0) issues.push("overflow " + width + " by " + over);
};
try {
  await mkdir("test-results", { recursive: true });
  const initial = await (await p.request.get(origin + "/api/market")).json();
  assert.equal(initial.demo, true);
  assert.equal(initial.ai, false);
  const unauthorized = await p.request.post(origin + "/api/ai", {
    headers: { Origin: origin },
    data: { path: "x" },
  });
  assert.equal(unauthorized.ok(), false);
  let calls = 0;
  await p.route("**/api/market", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const res = await route.fetch();
    const json = await res.json();
    await route.fulfill({ response: res, json: { ...json, ai: !!json.me } });
  });
  await p.route("**/api/ai", async (route) => {
    calls++;
    const { paths } = route.request().postDataJSON();
    assert.equal(paths.length, calls === 1 ? 2 : 1);
    assert.equal(new Set(paths).size, paths.length);
    if (calls === 4)
      return route.fulfill({
        json: {
          review: "phone",
          category: "Elektronik",
          brand: "Apple",
          model: "",
          color: "",
          size: "",
          title: "",
          analysis: "",
          description: "",
          condition: null,
          product_type: "",
          sale: null,
          rent: null,
        },
      });
    if (calls === 2)
      return route.fulfill({
        status: 400,
        json: {
          error:
            "Görsel analizi tamamlanamadı. Model ve kota ayarlarını kontrol edin.",
        },
      });
    await route.fulfill({
      json: {
        title: "Sony WH-1000XM4 kulaklık",
        brand: "Sony",
        color: "Siyah",
        model: "XM4",
        product_type: "Kulaklık",
        category: "Elektronik",
        size: "",
        sale: 4500,
        rent: 130,
        condition: 9,
        description: "Gürültü önleyici kulak üstü kulaklık.",
        analysis:
          "Kulak pedlerinde belirgin aşınma görünmüyor. Pil ömrünü ve bağlantıyı kontrol et.",
      },
    });
  });
  await p.goto(origin);
  await p.locator(".cookieActions button").first().click();
  await p.locator(".cookieBar").waitFor({ state: "hidden" });
  await p.locator(".top nav .btn").click();
  await p.waitForURL("**/ilan-ver");
  await form.waitFor();
  assert.equal(new URL(p.url()).pathname, "/ilan-ver");
  assert.equal(await p.locator("dialog").count(), 0);
  await snap("guest");
  await form.locator(".uploadZone button").click();
  await p.locator("dialog .outline").nth(3).click();
  await form.getByRole("checkbox").waitFor();
  await snap("empty");
  await size(390);
  await snap("mobile");
  await size(1360);
  await field("model").fill("XM4");
  await form
    .locator("input[type=file]")
    .setInputFiles(["public/0.webp", "public/1.webp"]);
  await p.locator(".editorGallery img").nth(1).waitFor();
  assert.equal(calls, 0);
  await form.getByRole("checkbox").check();
  await p.locator(".analysis").waitFor();
  assert.equal(calls, 1);
  assert.equal(await field("title").inputValue(), "Sony WH-1000XM4 kulaklık");
  await field("model").fill("WH-1000XM4");
  await snap("result");
  await p.locator(".switchMode").click();
  await size(390);
  await snap("dark");
  for (let lang of ["de", "en", "fr", "es", "zh", "ru", "ja", "tr"]) {
    await p.locator(".language select").selectOption(lang);
    await p.waitForFunction(
      (l) => document.documentElement.lang.startsWith(l),
      lang,
    );
    for (let w of [320, 390, 768, 940, 1250]) await size(w);
  }
  assert.equal(calls, 1);
  await p.locator(".setCover").click();
  await p.locator(".editorGallery .removeFile").last().click();
  await p.locator(".aiBox .warning").waitFor();
  assert.equal(await field("title").inputValue(), "");
  assert.equal(await field("model").inputValue(), "WH-1000XM4");
  await p.locator(".aiCommands button").click();
  await p.locator(".analysis").waitFor();
  assert.equal(await field("model").inputValue(), "WH-1000XM4");
  await p.locator(".analysis button").click();
  assert.equal(await field("model").inputValue(), "WH-1000XM4");
  assert.equal(await field("sale").inputValue(), "");
  assert.equal(calls, 3);
  await field("model").fill("");
  await p.locator(".aiCommands button").click();
  await p.locator(".reviewFields").waitFor();
  assert.equal(await field("sale").inputValue(), "");
  assert.equal(await field("rent").inputValue(), "");
  assert.equal(await form.locator("input[name=condition]:checked").count(), 0);
  assert.equal(await form.locator(".suggestedPrice").count(), 0);
  await p.locator(".reviewFields button").first().click();
  assert.equal(await p.evaluate(() => document.activeElement.name), "model");
  await field("model").fill("iPhone 15");
  await field("color").fill("Siyah");
  assert.match(await field("title").inputValue(), /iPhone 15/);
  assert.match(await field("description").inputValue(), /iPhone 15 · Siyah/);
  await size(320);
  await snap("phone-review");
  assert.deepEqual(issues, []);
  console.log(
    "Standalone editor, permission, AI, retry, undo, manual edits, mobile layouts OK",
  );
} catch (e) {
  await snap("failure");
  throw e;
} finally {
  await browser.close();
}
