import { afterAll, beforeAll, describe, expect, test } from "vitest";
import pg from "pg";
import { requestPool, withConnections } from "../../src/db/workerPool.ts";
import { clearOld } from "../../src/services/system/clearOld.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("the Worker's database connections", () => {
  const pool = requestPool(() => url!);
  const pid = async () => (await pool.query("select pg_backend_pid() as pid")).rows[0].pid as number;
  const alive = async (id: number) => (await pool.query("select 1 from pg_stat_activity where pid = $1", [id])).rowCount;

  test("one request keeps one connection, then closes it", async () => {
    const seen = await withConnections(async () => [await pid(), await pid(), await pid()]);
    expect(new Set(seen).size).toBe(1);
    await expect.poll(() => alive(seen[0])).toBe(0);
  });

  test("queries at the same moment do not wait for each other, and requests do not share", async () => {
    const both = await withConnections(() => Promise.all([pid(), pid()]));
    expect(new Set(both).size).toBe(2);
    const [a, b] = await Promise.all([withConnections(pid), withConnections(pid)]);
    expect(a).not.toBe(b);
  });

  test("work that outlives its request still reaches the database", async () => {
    let later: Promise<number> | undefined;
    await withConnections(async () => {
      later = new Promise((done) => setTimeout(done, 50)).then(pid);
      return pid();
    });
    const id = await later!;
    await expect.poll(() => alive(id)).toBe(0);
  });

  test("a failed transaction gives its connection back clean", async () => {
    await withConnections(async () => {
      const client = await pool.connect();
      await client.query("begin");
      await client.query("select 1/0").catch(() => client.query("rollback"));
      client.release();
      expect(await pid()).toBeTypeOf("number");
    });
  });
});

describe.skipIf(!url)("clearing old sign-in rows", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=clear_test" });
  beforeAll(() => pool.query(`drop schema if exists clear_test cascade; create schema clear_test;
    create table "rateLimit" (key text, "lastRequest" bigint); create table "session" (id text, "expiresAt" timestamptz); create table "verification" (id text, "expiresAt" timestamptz); create table code_sends (sent_at timestamptz); create table sign_ins (at timestamptz);`));
  afterAll(() => pool.end());

  test("only ended ones go", async () => {
    await pool.query(`insert into "rateLimit" values ('old', 0), ('new', ${Date.now()})`);
    for (const t of ["session", "verification"]) await pool.query(`insert into "${t}" values ('old', now() - interval '1 hour'), ('new', now() + interval '1 hour')`);
    await clearOld(pool);
    expect((await pool.query('select key from "rateLimit" union all select id from "session" union all select id from "verification"')).rows.map((r) => r.key)).toEqual(["new", "new", "new"]);
  });
});
