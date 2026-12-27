import { test } from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
import { readFileSync } from "node:fs";
test("Vitrin sahibinin soyadı özel kalır, profil güncellemesi yalnızca oturum sahibine uygulanır", async (t) => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(readFileSync("migrations/004_profile.sql", "utf8"));
  const id = (n) => "10000000-0000-4000-8000-00000000000" + n;
  const call = async (n, a) =>
    (await db.query("select public.market($1,$2) result", [id(n), a])).rows[0]
      .result;
  const data = {
    first_name: "Ege Can",
    last_name: "Öztürk",
    nickname: "deneme26",
    bio: "Gitar",
    avatar: "",
    id: id(1),
  };
  const save = (n, d) =>
    db.query("select public.save_profile($1,$2::jsonb)", [
      id(n),
      JSON.stringify(d),
    ]);
  const other = await call(1, "me");
  await save(2, data);
  assert.deepEqual(await call(1, "me"), other);
  const me = await call(2, "me");
  assert.equal(me.last_name, data.last_name);
  assert.equal(me.display_name, "Ege Can Ö.");
  const state = await call(1, "state");
  assert.equal(state.sellers.find((x) => x.id === id(2)).name, me.display_name);
  assert(!JSON.stringify(state).includes(data.last_name));
  await assert.rejects(save(5, data));
  await assert.rejects(save(3, data));
  await assert.rejects(save(2, { ...data, avatar: id(1) + "/test.jpg" }));
});
