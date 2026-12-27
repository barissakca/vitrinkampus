import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const base = "http://127.0.0.1:3000";
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(9000);
  const state = await (await p.request.get(base + "/api/market")).json();
  assert(state.demo);
  const summary = await p.request.get(base + "/api/market?unread=1", {
    headers: { cookie: "vk-demo=2" },
  });
  assert.equal(summary.status(), 200);
  assert.equal(typeof (await summary.json()).count, "number");
  await p.route("**/api/market?unread=1", (r) => {
    const unread = state.messages.filter(
      (m) => !m.read_at && m.recipient === state.me.id,
    );
    return r.fulfill({
      json: {
        userId: state.me.id,
        count: unread.length,
        latest: unread.at(-1) || null,
      },
    });
  });

  const item = state.items.find((i) => i.sale);
  state.me = { status: "verified", id: "buyer", display_name: "Test" };
  state.messages = [];
  await p.route("**/api/market", async (r) => {
    if (r.request().method() === "GET") return r.fulfill({ json: state });
    const d = r.request().postDataJSON();
    if (d.action === "seen") {
      for (const m of state.messages)
        if (m.recipient === state.me.id && d.ids.includes(m.id))
          m.read_at = new Date().toISOString();
      return r.fulfill({ json: {} });
    }
    assert.equal(d.action, "message");
    assert.equal(d.recipient, item.owner);
    state.messages.push({
      ...d,
      peer: item.name,
      id: String(state.messages.length),
      sender: "buyer",
      created_at: new Date().toISOString(),
    });
    await r.fulfill({ json: {} });
  });
  await p.goto(base + "/urun/" + item.id);
  await p.locator(".cookieActions button").first().click();
  await p.locator('a[href^="/mesajlar?"]').first().click();
  await p.locator(".draft input").fill("Merhaba");
  await p.locator(".draft button").click();
  await p.locator(".bubble").first().waitFor();
  await p.locator(".compose select").selectOption("sale");
  await p.locator("input[name=price]").fill("500");
  await p.locator(".draft button").click();
  await p.locator(".bubble").nth(1).waitFor();
  assert.equal(await p.locator("dialog").count(), 0);
  await p.screenshot({ path: "test-results/chat-desktop.png" });
  await p.setViewportSize({ width: 360, height: 740 });
  await p.locator(".switchMode").click();
  await p.waitForTimeout(350);
  await p.screenshot({ path: "test-results/chat-mobile.png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.locator(".chatHead a").click();
  await p.locator(".mailList a").click();
  await p.locator(".bubble").nth(1).waitFor();
  await p.locator(".receipt").first().waitFor();
  state.messages[0].read_at = new Date().toISOString();
  await p.locator(".receipt.seen").waitFor();
  await p.goto(base + "/");
  await p.locator(".messageIcon").waitFor();
  state.messages.push({
    id: "in",
    sender: item.owner,
    recipient: "buyer",
    peer: item.name,
    body: "Gelen",
    listing: item.id,
    created_at: new Date().toISOString(),
  });
  await p.locator(".messageNotice a").waitFor();
  assert.equal(await p.locator(".messageIcon b").innerText(), "1");
  await p.screenshot({ path: "test-results/alert.png" });
  await p.locator(".messageNotice a").click();
  await p.locator(".bubble").filter({ hasText: "Gelen" }).waitFor();
  await p.waitForFunction(() => !document.querySelector(".messageIcon b"));
  assert.ok(state.messages.pop().read_at);
  state.me.id = item.owner;
  state.messages.push({
    ...state.messages[0],
    id: "other",
    read_at: null,
    sender: "buyer2",
    body: "İkinci",
  });
  await p.goto(base + "/mesajlar");
  await p.locator(".mailList a").nth(1).waitFor();
  assert.equal(await p.locator(".messageIcon b").innerText(), "2");
  assert.equal(await p.locator(".threadCount").count(), 2);
  await p.locator(".mailList a").filter({ hasText: "İkinci" }).click();
  await p.locator(".bubble").waitFor();
  assert.equal(await p.locator(".bubble").count(), 1);
  await p.waitForFunction(
    () => document.querySelector(".messageIcon b")?.textContent === "1",
  );
  assert.ok(state.messages.at(-1).read_at);
  assert.ok(!state.messages[1].read_at);
  console.log("OK");
} finally {
  await browser.close();
}
