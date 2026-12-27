import { chromium } from "playwright-core";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, cpSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
const label = process.argv[2] || "current";
assert.match(label, /^[a-z0-9-]+$/);
const root = resolve("test-results");
mkdirSync(root, { recursive: true });
const base = "http://127.0.0.1:3179";
const now = () => performance.now();
const round = (n) => Math.round(n * 10) / 10;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const runs = [];
async function load(level, count) {
  const durations = [];
  let next = 0,
    errors = 0;
  const start = now();
  await Promise.all(
    Array.from({ length: level }, async () => {
      while (next < count) {
        const i = next++,
          slot = i % 5,
          t = now();
        try {
          const r = await fetch(base + "/api/market", {
            headers: slot ? { cookie: "vk-demo=" + slot } : {},
            signal: AbortSignal.timeout(15000),
          });
          const data = await r.json();
          if (
            !r.ok ||
            data.items?.length !== 24 ||
            (slot ? !data.me?.id.endsWith("00" + slot) : data.me !== null)
          )
            errors++;
        } catch {
          errors++;
        }
        durations.push(now() - t);
      }
    }),
  );
  const elapsed = now() - start;
  durations.sort((a, b) => a - b);
  const q = (p) => round(durations[Math.ceil(p * count) - 1]);
  return {
    level,
    count,
    errors,
    p50: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
    max: q(1),
    rps: round((count * 1000) / elapsed),
  };
}
async function trial(i) {
  const dir = mkdtempSync(join(root, "perf-"));
  for (const name of [
    "src",
    "public",
    "schema.sql",
    "package.json",
    "tsconfig.json",
    "next.config.ts",
    "postcss.config.mjs",
    "migrations",
  ])
    cpSync(name, join(dir, name), { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await ctx.addCookies([
    { url: base, name: "vk-choice", value: "allow" },
    { url: base, name: "vk-demo", value: "2" },
  ]);
  const page = await ctx.newPage();
  const records = [];
  page.on("request", (req) => {
    if (
      req.url() === base + "/api/market" ||
      req.url() === base + "/api/preferences"
    )
      records.push(req);
  });
  page.on("pageerror", (e) => console.error(e.message.slice(0, 150)));
  const started = now();
  const proc = spawn(
    process.execPath,
    [
      resolve("node_modules/next/dist/bin/next"),
      "dev",
      "--webpack",
      "--hostname",
      "127.0.0.1",
      "-p",
      "3179",
    ],
    {
      cwd: dir,
      windowsHide: true,
      env: {
        ...process.env,
        DEMO_MODE: "true",
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_TELEMETRY_DISABLED: "1",
        GROQ_API_KEY: "",
      },
    },
  );
  let log = "";
  try {
    await new Promise((ok, fail) => {
      const timeout = setTimeout(() => fail(Error("timeout")), 60000);
      timeout.unref();
      proc.stdout.on("data", (chunk) => {
        log += chunk;
        if (log.includes("Ready in")) {
          clearTimeout(timeout);
          ok();
        }
      });
      proc.stderr.on("data", (chunk) => (log += chunk));
      proc.once("exit", () => fail(Error("server exited")));
    });
    const ready = round(now() - started);
    async function visit(path, selector) {
      records.length = 0;
      const nav = now();
      await page.goto(base + path, { waitUntil: "commit", timeout: 60000 });
      await page.locator(selector).first().waitFor({ timeout: 60000 });
      const visible = round(now() - nav),
        total = round(now() - started);
      await page.waitForTimeout(550);
      const calls = [];
      for (const req of records) {
        const res = await req.response();
        if (!res) throw Error("missing response");
        await res.finished();
        const t = req.timing();
        calls.push({
          path: new URL(req.url()).pathname,
          status: res.status(),
          ms: round(t.responseEnd - t.requestStart),
          server: res.headers()["server-timing"],
        });
      }
      const metrics = await page.evaluate(() => ({
        ttfb: Math.round(
          performance.getEntriesByType("navigation")[0].responseStart,
        ),
        js: performance
          .getEntriesByType("resource")
          .filter((e) => e.name.includes(".js?") || e.name.endsWith(".js"))
          .reduce((s, e) => s + e.decodedBodySize, 0),
      }));
      return { visible, total, ...metrics, calls };
    }
    const cold = await visit("/", ".gridList .card");
    const product = await visit(
      "/urun/20000000-0000-4000-8000-000000000001",
      ".product h1",
    );
    const warm = await visit("/", ".gridList .card");
    const tests = [];
    await load(4, 20);
    for (const level of [1, 5, 15, 30])
      tests.push(await load(level, level === 1 ? 40 : 120));
    const result = { ready, cold, product, warm, tests };
    console.log(i, JSON.stringify(result));
    runs.push(result);
    writeFileSync(
      join(root, label + "-perf.json"),
      JSON.stringify(runs, null, 2),
    );
  } finally {
    writeFileSync(join(root, label + "-" + i + ".log"), log);
    await ctx.close();
    if (proc.exitCode === null) {
      const done = once(proc, "exit");
      if (process.platform === "win32")
        spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], {
          windowsHide: true,
        });
      else proc.kill();
      await done;
    }
    if (dirname(dir) === root && dir.startsWith(join(root, "perf-")))
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
      } catch (e) {
        console.warn("Temporary directory retained", dir, e.code);
      }
  }
}
try {
  for (let i = 1; i <= (process.argv[3] === "single" ? 1 : 2); i++) await trial(i);
} finally {
  await browser.close();
}

