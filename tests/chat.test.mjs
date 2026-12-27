import { test } from "node:test";
import assert from "node:assert/strict";
import { database } from "./db.mjs";
test("Aynı ilanın alıcıları birbirlerinin mesajlarını ve satıcı yanıtlarını göremez", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const id = (n) => "10000000-0000-4000-8000-00000000000" + n;
  const call = async (n, a, d = {}) =>
    (
      await db.query("select public.market($1,$2,$3) result", [
        id(n),
        a,
        JSON.stringify(d),
      ])
    ).rows[0].result;
  const item = (await call(1, "state")).items.find((i) => i.owner === id(3));
  const send = (n, to, body) =>
    call(n, "message", { listing: item.id, recipient: id(to), body });
  const read = async (n) =>
    (await call(n, "state")).messages.map((x) => x.body);
  await assert.rejects(send(3, 2, "erken"));
  await send(1, 3, "A");
  await send(2, 3, "B");
  await send(3, 1, "C");
  await send(3, 2, "D");
  await assert.rejects(send(1, 2, "yanlış"));
  assert.deepEqual(await read(1), ["A", "C"]);
  assert.deepEqual(await read(2), ["B", "D"]);
  assert.deepEqual(await read(3), ["A", "B", "C", "D"]);
  assert.deepEqual(await read(4), []);
  const status = async (n, seen = []) =>
    (
      await db.query("select public.inbox_status($1,$2::uuid[]) result", [
        id(n),
        seen,
      ])
    ).rows[0].result;
  const [a, b, c] = (await call(3, "state")).messages;
  assert.equal((await status(3)).count, 2);
  await status(1, [a.id]);
  await status(4, [b.id]);
  assert.equal((await status(3)).count, 2);
  assert.equal((await status(3, [a.id, c.id])).count, 1);
  assert.equal((await status(3)).latest.id, b.id);
  assert.equal((await status(1)).count, 1);
  const stamp = (await call(1, "state")).messages[0].read_at;
  assert.ok(stamp);
  await status(3, [a.id, b.id]);
  assert.equal((await call(1, "state")).messages[0].read_at, stamp);
  assert.equal((await status(3)).count, 0);
  await assert.rejects(status(5));
  await db.exec(
    (await import("node:fs")).readFileSync("migrations/003_chat.sql", "utf8"),
  );
  assert.equal((await status(3)).count, 0);
});
