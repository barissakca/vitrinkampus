import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const store = globalThis as typeof globalThis & { campusDb?: Promise<PGlite> };
const scripts = [
  "src/server/local.sql",
  "schema.sql",
  "src/server/seed.sql",
  "src/server/popular.sql",
  "src/server/discovery-demo.sql",
];

async function initialize() {
  const start = performance.now();
  const db = new PGlite();
  try {
    const sql = await Promise.all(
      scripts.map((name) => readFile(process.cwd() + "/" + name, "utf8")),
    );
    // schema.sql includes all migrations. Never replay them on a second reader.
    for (const script of sql) await db.exec(script);
    console.info(
      "Vitrin demo DB ready (ms)",
      Math.round(performance.now() - start),
    );
    return db;
  } catch (error) {
    await db.close().catch(() => {});
    throw error;
  }
}

export function local() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.DEMO_MODE !== "true" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL
  )
    throw Error("Demo kapalı.");
  // Share startup across the warmup and all readers, including fast refresh.
  return (store.campusDb ??= initialize().catch((error) => {
    delete store.campusDb;
    throw error;
  }));
}
