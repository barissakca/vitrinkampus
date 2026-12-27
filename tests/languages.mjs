import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const base = "http://127.0.0.1:3000";
const p = await browser.newPage({ viewport: { width: 1440, height: 1020 } });
const problems = [];
p.on("pageerror", (e) => problems.push(e.message));
p.setDefaultTimeout(12000);
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "test-results/" + name + ".png" });
};
const change = async (code) => {
  await p.locator(".language select").selectOption(code);
  await p.waitForFunction(
    (c) => document.documentElement.lang.startsWith(c),
    code,
  );
};
try {
  await mkdir("test-results", { recursive: true });
  await p.goto(base);
  await p.locator(".card").first().waitFor();
  await p.locator(".switchMode").click();
  await p.locator('html[data-theme="dark"]').waitFor();
  await change("en");
  assert.equal(
    await p
      .locator(".card h3")
      .filter({ hasText: "Sony WH-1000XM4 Headphones" })
      .count(),
    1,
  );
  await p.mouse.move(0, 0);
  await shot("theme-en");
  await p.locator(".cookieActions button").first().click();
  await p.locator(".cookieBar").waitFor({ state: "hidden" });
  assert.ok(
    !(await p.context().cookies()).some((c) => c.name === "vk-audience"),
  );
  const colors = p
    .locator(".filterRail select")
    .filter({ has: p.locator('option[value="Siyah"]') });
  await colors.selectOption("Siyah");
  await change("de");
  assert.equal(await colors.inputValue(), "Siyah");
  assert.equal(await colors.locator("option:checked").innerText(), "Schwarz");
  await colors.selectOption("");
  for (const [code, heading] of Object.entries({
    en: "Latest listings",
    de: "Neue Anzeigen",
    es: "Últimos anuncios",
    ru: "Свежие объявления",
    ja: "新着商品",
    zh: "最新发布",
    fr: "Nouveautés",
    tr: "Güncel ilanlar",
  })) {
    await change(code);
    assert.equal(await p.locator(".tools h2").innerText(), heading);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await p.setViewportSize({ width, height: 850 });
      const dimensions = await p.evaluate(() => {
        const top = document.querySelector(".top"),
          logo = top.querySelector(".brand").getBoundingClientRect(),
          nav = top.querySelector("nav").getBoundingClientRect();
        return [
          document.documentElement.scrollWidth - innerWidth,
          logo.right - nav.left,
        ];
      });
      if (dimensions[0] > 0 || dimensions[1] > 0)
        problems.push(code + " " + width + ": " + dimensions);
      if (width === 390 && ["de", "ru", "tr", "zh"].includes(code))
        await shot("theme-" + code);
    }
    console.log(code + " OK");
  }
  await p.setViewportSize({ width: 1280, height: 940 });
  await change("de");
  await p.reload();
  await p.locator(".card").first().waitFor();
  assert.equal(await p.locator("html").getAttribute("lang"), "de");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.locator(".card a").first().click();
  await p.locator(".protection").waitFor();
  await shot("theme-product");
  await p.locator(".login").click();
  await p.locator("dialog .outline").nth(3).click();
  await p.locator(".top nav .btn").click();
  await p.locator("form.editor select:enabled").first().waitFor();
  assert.equal(new URL(p.url()).pathname, "/ilan-ver");
  await shot("theme-listing");
  assert.equal(await p.locator("dialog").count(), 0);
  for (const code of ["en", "de", "fr", "es", "ru", "ja", "zh", "tr"]) {
    await change(code);
    await p.setViewportSize({ width: 320, height: 700 });
    const overlap = await p.evaluate(
      () =>
        document.querySelector(".top .brand").getBoundingClientRect().right -
        document.querySelector(".top nav").getBoundingClientRect().left,
    );
    if (overlap > 0) problems.push(code + " logged in at 320px: " + overlap);
  }
  await p.setViewportSize({ width: 1280, height: 940 });
  await change("de");
  await p.goto(base + "/sss");
  assert.equal(await p.locator(".reading details").count(), 13);
  assert.equal(
    await p.locator(".reading summary").first().innerText(),
    "Was ist Vitrin Kampüs?",
  );
  await p.locator(".reading details").first().click();
  await shot("theme-faq");
  await p.locator(".reading input").fill("studienprojekt");
  assert.ok((await p.locator(".reading details").count()) >= 1);
  await change("ja");
  await p.locator(".switchMode").click();
  await p.goto(base + "/kvkk");
  await p.locator(".reading").waitFor();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "light");
  assert.equal(await p.locator("html").getAttribute("lang"), "ja");
  assert.equal(await p.locator(".reading > section").count(), 3);
  assert.ok(
    (await p.locator(".reading").innerText()).includes("アカウント情報"),
  );
  await shot("theme-policy");
  await p.locator(".summaryOriginal summary").click();
  await p.locator(".summaryOriginal [lang=tr] h2").first().waitFor();
  await p.goto(base + "/cerezler");
  assert.match(await p.locator(".reading").innerText(), /vk-theme/);
  assert.deepEqual(problems, []);
} catch (e) {
  await shot("locale-failure");
  throw e;
} finally {
  await browser.close();
}
