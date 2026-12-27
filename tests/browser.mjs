import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const origin =
  process.env.VK_TEST_PORT === "3128"
    ? "http://127.0.0.1:3128"
    : "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  await mkdir("test-results", { recursive: true });
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 350));
  });
  p.setDefaultTimeout(18000);
  await p.goto(origin);
  await p.locator(".card,.warning").first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  const shot = (name) =>
    p.screenshot({ path: "test-results/" + name + ".png" });
  await p.getByRole("button", { name: "Çerezleri reddet" }).click();
  await p.locator(".cookieBar").waitFor({ state: "hidden" });
  await shot("desktop");
  assert.equal(await p.locator(".card").count(), 24);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Giriş yap");
  await click("Cem U. · Kitap sahibi");
  await p.getByRole("button", { name: "Hesabım" }).waitFor();
  if (!(await p.getByLabel("Favorilerden çıkar").count()))
    await click("Favorilere ekle");
  await p.getByLabel("Favorilerden çıkar").first().waitFor();
  await p.getByText("28 Jant Şehir Bisikleti", { exact: true }).first().click();
  await p.getByRole("button", { name: /^Sepete (ekle|git)$/ }).waitFor();
  if (await p.getByRole("button", { name: "Sepete ekle" }).count())
    await click("Sepete ekle");
  await p.getByRole("button", { name: "Sepete git" }).waitFor();
  await p.locator(".discussion textarea").fill("Kilit de dahil mi?");
  await click("Yayınla");
  await p
    .locator(".comment p")
    .filter({ hasText: "Kilit de dahil mi?" })
    .first()
    .waitFor();
  await p.locator(".sellerMini").first().click();
  await p.locator(".sellerHeader").waitFor();
  await p.locator('.pickStars input[value="4.5"]').check();
  await p.locator(".discussion textarea").fill("Çok yardımcı oldu.");
  await p.locator(".discussion form button").first().click();
  await p
    .locator(".comment p")
    .filter({ hasText: "Çok yardımcı oldu." })
    .first()
    .waitFor();
  await click("Sepetim");

  await p.locator(".dates button:enabled").first().click();
  await p.locator(".dates button:enabled").first().click();
  await shot("calendar");
  await click("Ödemeye geç");
  await click("Ödemeyi tamamla");
  await p.locator(".basketEmpty a").first().click();
  await p.getByText("Alıcı · Havuzda güvende").first().waitFor();
  await p.goto(origin);
  await p.locator(".card").first().waitFor();
  await click("Hesabım");
  await p.waitForURL("**/hesabim");
  await click("Profilimi düzenle");
  await p.locator('[name="first_name"]').fill("Cem");
  await p.locator('[name="last_name"]').fill("Uysal");
  await p.getByLabel("Kullanıcı adı", { exact: true }).fill("yeni_profil");
  await p
    .locator(".photoEditor input[type=file]")
    .setInputFiles("public/0.webp");
  await p.getByText("Fotoğrafı kaldır").waitFor();
  await click("Profili kaydet");
  await p.locator(".login img").waitFor();
  await click("İlan ver");
  await p.locator("input[type=file]").setInputFiles("public/2.webp");
  await p.locator(".removeFile").waitFor();
  await p
    .locator("form.editor select[name=category]")
    .selectOption("Elektronik");
  await p.locator('input[name=condition][value="9"]').check();
  await p.getByLabel("İlan başlığı").fill("Örnek test ilanı");
  await p.getByLabel("Açıklama").fill("Deneme fotoğraf makinesi");
  await p.getByLabel("Satış (₺)").fill("4000");
  await p.getByLabel("Günlük (₺)").fill("125");
  await p
    .locator("form.editor")
    .getByLabel("Marka", { exact: true })
    .fill("Kampüs");
  await click("İlanı yayınla");
  await p.waitForURL("**/urun/*");
  await p
    .getByRole("heading", { name: "Örnek test ilanı", exact: true })
    .waitFor();
  await p.goto(origin + "/ekip");
  await p.getByText("Barış Ali Akça").waitFor();
  const root = origin + "/api/";
  const api = async (slot) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { Origin: origin },
    });
    const result = await ctx.request.post(root + "auth", {
      data: { action: "demo", slot },
    });
    assert.ok(result.ok());
    return ctx.request;
  };
  const student = await api(5),
    admin = await api(1),
    outsider = await api(3);
  const uploaded = await student.post(root + "media", {
    multipart: {
      bucket: "student-docs",
      file: {
        name: "test.webp",
        mimeType: "image/webp",
        buffer: await (
          await import("node:fs/promises")
        ).readFile("public/1.webp"),
      },
    },
  });
  const { path } = await uploaded.json();
  assert.ok(path);
  const data = {
    action: "identity",
    document: path,
    tc: "10000000145",
    student: "EX123",
    phone: "05000000000",
    department: "Test",
    name: "Deneme Öğrenci",
  };
  assert.equal((await student.post(root + "market", { data })).status(), 400);
  data.tc = "10000000146";
  assert.equal((await student.post(root + "market", { data })).status(), 200);
  const [row] = await (
    await admin.post(root + "market", { data: { action: "queue" } })
  ).json();
  assert.equal(row.tc, data.tc);
  const media =
    root + "media?bucket=student-docs&path=" + encodeURIComponent(path);
  assert.equal((await outsider.get(media)).status(), 400);
  assert.equal((await admin.get(media)).status(), 200);
  assert.equal(
    (
      await admin.post(root + "market", {
        data: {
          action: "review",
          id: row.id,
          submitted: row.submitted,
          approve: true,
        },
      })
    ).status(),
    200,
  );
  assert.equal((await admin.get(media)).status(), 400);
  assert.equal(
    (await (await student.get(root + "market")).json()).me.status,
    "verified",
  );
  console.log("Identity API OK");
} finally {
  await browser.close();
}
