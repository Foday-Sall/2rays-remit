import { readdir, readFile } from "node:fs/promises";
import type { Pool } from "pg";

const folder = new URL("../../migrations/", import.meta.url);

export async function pending(pool: Pool, dir = folder) {
  const done = new Set((await pool.query("select name from schema_migrations")).rows.map((r) => r.name));
  return (await readdir(dir)).filter((f) => f.endsWith(".sql") && !done.has(f)).sort();
}

// Runs each SQL file once, in name order. Better Auth's own tables come from `npx auth migrate`.
export async function migrate(pool: Pool, dir = folder) {
  await pool.query("create table if not exists schema_migrations (name text primary key)");
  for (const name of await pending(pool, dir)) {
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("set local statement_timeout = 0"); // a change to a big table may take long
      await client.query(await readFile(new URL(name, dir), "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [name]);
      await client.query("commit");
    } catch (e) {
      await client.query("rollback");
      throw e;
    } finally {
      client.release();
    }
  }
}

if (import.meta.main) {
  const { pool } = await import("./pool.ts");
  await migrate(pool);
  await pool.end();
  console.log("Migrations done");
}
