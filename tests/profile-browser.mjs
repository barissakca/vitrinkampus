import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const base = "http://127.0.0.1:3000";
  const p = await browser.newPage({ viewport: { width: 1340, height: 920 } });
  p.setDefaultTimeout(9000);
  await p.context().addCookies([{ name: "vk-demo", value: "2", url: base }]);
  const state = await (await p.request.get(base + "/api/market")).json();
  assert(state.me && state.demo);
  await p.route("**/api/market", (r) => {
    if (r.request().method() === "GET") return r.fulfill({ json: state });
    const data = r.request().postDataJSON();
    assert.equal(data.action, "profile");
    Object.assign(state.me, data);
    return r.fulfill({ json: {} });
  });
  await p.route("**/api/media", (r) =>
    r.fulfill({ json: { path: "/0.webp" } }),
  );
  await p.goto(base);
  await p.locator(".cookieActions button").first().click();
  await p.locator(".login").click();
  await p.waitForURL("**/hesabim");
  await p.locator(".myTabs").waitFor();
  assert.equal(await p.locator("dialog").count(), 0);
  const shot = async (name) => {
    await p.waitForTimeout(420);
    await p.screenshot({ path: "test-results/" + name + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  await shot("vitrin");
  await p.locator(".myActions button").click();
  await p.locator("[name=first_name]").fill("Ege Can");
  await p.locator("[name=last_name]").fill("Öztürk");
  await p.locator("[name=nickname]").fill("egedeneme");
  await p.locator("[name=bio]").fill("Bisiklet ve müzik.");
  await p
    .locator(".photoEditor input[type=file]")
    .setInputFiles("public/0.webp");
  await p.locator(".photoEditor img.avatar").waitFor();
  await p.locator(".myEditor .orange").click();
  await p
    .locator(".myIntro h1")
    .filter({ hasText: "Ege Can Öztürk" })
    .waitFor();
  await p.reload();
  await p
    .locator(".myIntro h1")
    .filter({ hasText: "Ege Can Öztürk" })
    .waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  await p.locator(".switchMode").click();
  await shot("vitrin-mobile");
  await p.locator(".myActions button").click();
  await shot("vitrin-edit");
  assert.equal(await p.locator("[name=nickname]").inputValue(), "egedeneme");
  await p.locator(".myEditor .myActions .outline").click();
  await p.locator(".myTabs button").nth(1).click();
  await p.locator(".myOrders").waitFor();
  console.log("OK");
} finally {
  await browser.close();
}
