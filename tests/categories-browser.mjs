import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 950 } });
  p.setDefaultTimeout(12000);
  await p.goto("http://127.0.0.1:3000/");
  await p.locator(".cookieActions button").first().click();
  await p.locator(".card").first().waitFor();
  const links = p.locator(".popularCategories a");
  const types = await links.evaluateAll((as) =>
    as.map((a) => new URL(a.href).searchParams.get("product_type")),
  );
  const { items } = await (
    await p.request.get("http://127.0.0.1:3000/api/market")
  ).json();
  assert.equal(new Set(types).size, 24);
  for (const t of types)
    assert(
      items.some((i) => i.product_type === t && i.active),
      t,
    );
  assert.equal(await p.locator(".cartIcon .lucide-shopping-cart").count(), 1);
  await p
    .locator(".popularCategories")
    .screenshot({ path: "test-results/popular.png" });
  await p.setViewportSize({ width: 375, height: 812 });
  await p
    .locator(".popularCategories")
    .screenshot({ path: "test-results/popular-mobile.png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await links.first().click();
  await p.locator(".tools h2").filter({ hasText: "Erkek Ayakkabı" }).waitFor();
  await p
    .locator(".card img")
    .first()
    .evaluate((img) => img.decode());
  assert.equal(await p.locator(".card").count(), 1);
  console.log("OK", types.length);
} finally {
  await browser.close();
}
