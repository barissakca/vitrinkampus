import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
export async function database() {
  const db = new PGlite();
  for (const file of [
    "src/server/local.sql",
    "schema.sql",
    "src/server/seed.sql",
  ])
    await db.exec(readFileSync(file, "utf8"));
  return db;
}
