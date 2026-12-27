import { test } from "node:test";
import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

// Keep network and session state isolated from the running site.
test("Kod kullanıcı, e-posta ve oturuma bağlıdır. Parola ve örnek giriş canlı akışı açamaz", async (t) => {
  const store = new Map(),
    requests = [];
  const jar = {
    get: (name) => store.get(name),
    set: (name, value, options) => store.set(name, { value, options }),
    delete: (key) => store.delete(key),
  };
  const user = {
    id: crypto.randomUUID(),
    email: "student@ogr.itu.edu.tr",
    email_confirmed_at: new Date().toISOString(),
  };
  const claims = { session_id: crypto.randomUUID(), sub: user.id };
  const client = {
    auth: {
      signInWithOtp: async (input) => {
        requests.push(input);
        return { error: null };
      },
      verifyOtp: async (input) =>
        input.token === "012345"
          ? { data: { user, session: { access_token: "test" } } }
          : { data: {}, error: {} },
      getClaims: async () => ({ data: { claims } }),
      getUser: async () => ({ data: { user } }),
      signOut: async () => ({}),
    },
  };
  Object.assign(process.env, {
    NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test",
    NEXT_PUBLIC_SITE_URL: "http://localhost",
    IDENTITY_KEY: randomBytes(32).toString("hex"),
  });
  globalThis.testOtp = { jar, client };
  const mock = {
    "next/headers": "export const cookies=async()=>globalThis.testOtp.jar",
    "@supabase/ssr":
      "export const createServerClient=()=>globalThis.testOtp.client",
    "@/server/university":
      "export const acceptsMail=async domain=>domain!=='random.edu.tr'",
  };
  const hooks = registerHooks({
    resolve(specifier, ctx, next) {
      if (Object.hasOwn(mock, specifier))
        return {
          shortCircuit: true,
          url: "data:text/javascript," + encodeURIComponent(mock[specifier]),
        };
      if (specifier.startsWith("@/"))
        return {
          shortCircuit: true,
          url: new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url)
            .href,
        };
      return next(specifier, ctx);
    },
  });
  t.after(() => {
    hooks.deregister();
    delete globalThis.testOtp;
  });
  const { POST } = await import("../src/app/api/auth/route.ts");
  const { actor } = await import("../src/server/core.ts");
  const post = (data) =>
    POST(
      new Request("http://localhost/api/auth", {
        method: "POST",
        headers: { origin: "http://localhost" },
        body: JSON.stringify({ email: user.email, ...data }),
      }),
    );
  assert.equal(await actor(), null);
  for (const body of [
    { action: "demo", slot: 1 },
    { action: "signup" },
    { action: "login", email: "x@test.com" },
    { action: "login", email: "x@random.edu.tr" },
    { action: "confirm", code: "012345" },
  ])
    assert.equal((await post(body)).status, 400);
  assert.equal(requests.length, 0);
  assert.equal((await post({ action: "signup", terms: "on" })).status, 200);
  assert.equal(requests[0].options.shouldCreateUser, true);
  assert.equal(await actor(), null);
  assert.equal((await post({ action: "login" })).status, 400);
  assert.equal(
    (
      await post({
        action: "confirm",
        email: "other@itu.edu.tr",
        code: "012345",
      })
    ).status,
    400,
  );
  assert.equal((await post({ action: "confirm", code: "000000" })).status, 400);
  assert.equal(await actor(), null);
  assert.equal((await post({ action: "confirm", code: "012345" })).status, 200);
  assert.equal(await actor(), user.id);
  assert.equal(jar.get("vk-otp").options.httpOnly, true);
  assert.equal((await post({ action: "confirm", code: "012345" })).status, 400);
  claims.session_id = crypto.randomUUID();
  assert.equal(await actor(), null);
  await post({ action: "logout" });
  assert(!store.has("vk-otp"));
  assert.equal(
    (await post({ action: "login", email: "other@itu.edu.tr" })).status,
    200,
  );
  assert.equal(requests[1].options.shouldCreateUser, false);
  assert.equal(await actor(), null);
});
