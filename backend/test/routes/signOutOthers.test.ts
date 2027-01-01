import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createApp } from "../../src/app.ts";
import { migrate } from "../../src/db/migrate.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("signing other phones out", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=signout_others_test" });
  const app = createApp({
    pool, limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    getUser: async (h: Record<string, unknown>) => ({ id: "awa", sessionId: String(h["x-session"]), freshSignIn: true }),
  } as never, { handler: async () => new Response("{}") } as never);
  const as = (device: string, session: string) => ({ "x-device-id": device.repeat(16), "x-session": session });
  const signOut = (device: string, session: string) => request(app).post("/api/auth/revoke-other-sessions").set(as(device, session));
  const sessions = async () => (await pool.query('select id from "session" order by id')).rows.map((r) => r.id);

  beforeAll(async () => {
    await pool.query("drop schema if exists signout_others_test cascade; create schema signout_others_test");
    await migrate(pool);
    await pool.query('create table "session" (id text primary key, "userId" text)');
  });
  afterAll(() => pool.end());

  test("locking to a phone signs the others out, and they cannot sign that phone out", async () => {
    await pool.query(`insert into "session" values ('mine', 'awa'), ('thief', 'awa')`);
    await signOut("t", "thief").expect(200); // not locked yet
    await request(app).put("/devices/lock").set(as("m", "mine")).send({ locked: true }).expect(200);
    expect(await sessions()).toEqual(["mine"]);
    await signOut("t", "thief").expect(403);
    await request(app).post("/API/AUTH/revoke-other-sessions/").set(as("t", "thief")).expect(403);
    await signOut("m", "mine").expect(200);
  });
});
