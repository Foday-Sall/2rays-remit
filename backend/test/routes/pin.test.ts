import { readFile } from "node:fs/promises";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createApp } from "../../src/app.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("PIN with a real database", () => {
  // Its own schema, so it can run beside the other test files.
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=pin_test" });
  const app = createApp({ pool, getUser: async (h: Record<string, unknown>) => (h["x-user"] ? { id: String(h["x-user"]), freshSignIn: !h["x-old"] } : null) } as never);
  const check = async (pin: string, user = "awa") => (await request(app).post("/pin/check").set("x-user", user).send({ pin })).body;

  beforeAll(async () => {
    await pool.query("drop schema if exists pin_test cascade; create schema pin_test");
    await pool.query(await readFile(new URL("../../migrations/007_pin.sql", import.meta.url), "utf8"));
    await pool.query(await readFile(new URL("../../migrations/010_devices.sql", import.meta.url), "utf8"));
  });
  afterAll(() => pool.end());

  test("is saved hashed and checked for its own account only", async () => {
    await request(app).put("/pin").set("x-user", "awa").send({ pin: "1234" }).expect(204);
    const { rows } = await pool.query("select pin_hash from user_pins");
    expect(rows[0].pin_hash).toHaveLength(64);
    expect(await check("1234")).toEqual({ ok: true });
    expect(await check("1234", "modou")).toEqual({ ok: false, missing: true });
    await request(app).get("/pin").expect(401);
  });

  test("an old sign-in can set a first PIN but cannot replace or remove it", async () => {
    await request(app).put("/pin").set("x-user", "isa").set("x-old", "1").send({ pin: "1111" }).expect(204);
    await request(app).put("/pin").set("x-user", "isa").set("x-old", "1").send({ pin: "2222" }).expect(403);
    await request(app).delete("/pin").set("x-user", "isa").set("x-old", "1").expect(403);
    expect(await check("1111", "isa")).toEqual({ ok: true });
  });

  test("locks after 5 wrong tries, and a reset clears it", async () => {
    for (let i = 0; i < 5; i++) expect(await check("0000")).toEqual({ ok: false });
    expect((await check("1234")).waitSeconds).toBeGreaterThan(0);
    await request(app).delete("/pin").set("x-user", "awa").expect(204);
    expect((await request(app).get("/pin").set("x-user", "awa")).body).toEqual({ set: false });
  });
});
