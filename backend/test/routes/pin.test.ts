import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createApp } from "../../src/app.ts";
import { migrate } from "../../src/db/migrate.ts";
import { allowCode } from "../../src/services/security/codeLimit.ts";
import { securityMessages } from "../../src/services/messages/emails.ts";
import { makeNotify } from "../../src/services/messages/notify.ts";
import { hashPin } from "../../src/services/security/pinHash.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("PIN with a real database", () => {
  // Its own schema, so test files can run side by side.
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=pin_test" });
  const mails: { user: string; text: string }[] = [];
  const app = createApp({ pool, limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(), notify: (user: string, m: { text: string }) => mails.push({ user, text: m.text }), getUser: async (h: Record<string, unknown>) => (h["x-user"] ? { id: String(h["x-user"]), freshSignIn: !h["x-old"] } : null) } as never);
  const check = async (pin: string, user = "awa") => (await request(app).post("/pin/check").set("x-user", user).send({ pin })).body;

  beforeAll(async () => {
    await pool.query("drop schema if exists pin_test cascade; create schema pin_test");
    await migrate(pool);
    await pool.query('create table "session" (id text primary key, "userId" text)');
    await pool.query('create table "user" (id text primary key, email text, "emailVerified" boolean)');
    await pool.query(`insert into "user" values ('fatou', 'fatou@example.com', true), ('nomail', 'x@example.com', false)`);
  });
  afterAll(() => pool.end());

  test("is saved hashed and checked for its own account only", async () => {
    await request(app).put("/pin").set("x-user", "awa").send({ pin: "123412" }).expect(204);
    const { rows } = await pool.query("select pin_hash from user_pins");
    expect(rows[0].pin_hash).toHaveLength(64);
    expect(await check("123412")).toEqual({ ok: true });
    expect(await check("123412", "modou")).toEqual({ ok: false, missing: true });
    expect(await check("999999")).toEqual({ ok: false });
    expect((await pool.query("select user_id, method, refused from sign_ins")).rows).toEqual([{ user_id: "awa", method: "pin", refused: "pin" }]);
    expect(await check("123412")).toEqual({ ok: true });
    await request(app).get("/pin").expect(401);
  });

  test("a PIN from before still works, and its owner can make it longer without signing in again", async () => {
    const before = await hashPin("4821");
    await pool.query("insert into user_pins (user_id, salt, pin_hash) values ('binta', $1, $2)", [before.salt, before.hash]);
    await pool.query(`insert into "session" values ('other', 'binta')`);
    const longer = async (body: object) => (await request(app).post("/pin/longer").set("x-user", "binta").set("x-old", "1").send(body).expect(200)).body;
    expect((await request(app).get("/pin").set("x-user", "binta")).body).toEqual({ set: true, digits: 4, approved: expect.any(Boolean) });
    expect(await check("4821", "binta")).toEqual({ ok: true });
    await request(app).put("/pin").set("x-user", "binta").send({ pin: "4821" }).expect(400);
    await request(app).post("/pin/longer").set("x-user", "binta").send({ old: "4821", pin: "5555" }).expect(400);
    expect(await longer({ old: "1111", pin: "739164" })).toEqual({ ok: false, digits: 4 });
    expect(await check("4821", "binta")).toEqual({ ok: true });
    expect(await longer({ old: "4821", pin: "739164" })).toEqual({ ok: true });
    expect((await request(app).get("/pin").set("x-user", "binta")).body).toEqual({ set: true, digits: 6, approved: expect.any(Boolean) });
    expect(await check("739164", "binta")).toEqual({ ok: true });
    expect(await check("4821", "binta")).toEqual({ ok: false });
    expect(await longer({ old: "4821", pin: "111222" })).toEqual({ ok: false, digits: 6 }); // once only
    expect(await check("739164", "binta")).toEqual({ ok: true });
    expect((await pool.query(`select 1 from "session" where "userId" = 'binta'`)).rowCount).toBe(0);
    expect(mails.at(-1)).toMatchObject({ user: "binta", text: expect.stringContaining("Your secret code was changed") });
  });

  test("guessing the old PIN through the longer-PIN door locks it the same way", async () => {
    const before = await hashPin("4821");
    await pool.query("insert into user_pins (user_id, salt, pin_hash) values ('omar', $1, $2)", [before.salt, before.hash]);
    const guess = (old: string) => request(app).post("/pin/longer").set("x-user", "omar").send({ old, pin: "739164" });
    await Promise.all(Array.from({ length: 12 }, (_, i) => guess(String(1000 + i))));
    expect((await guess("4821")).body.waitSeconds).toBeGreaterThan(0);
  });

  test("an old sign-in can set a first PIN but cannot replace or remove it", async () => {
    await request(app).put("/pin").set("x-user", "isa").set("x-old", "1").send({ pin: "111111" }).expect(204);
    await request(app).put("/pin").set("x-user", "isa").set("x-old", "1").send({ pin: "222222" }).expect(403);
    await request(app).delete("/pin").set("x-user", "isa").set("x-old", "1").expect(403);
    expect(await check("111111", "isa")).toEqual({ ok: true });
  });

  const post = (path: string, body: object, user = "fatou") => request(app).post(path).set("x-user", user).set("x-old", "1").send(body);
  const lastCode = () => mails.filter((m) => m.text.includes("Type this code")).at(-1)!.text.match(/\n(\d{6})\n/)![1]!;
  const wrong = (code: string) => (code === "000000" ? "000001" : "000000");

  test("a forgotten PIN is replaced with an emailed code, without signing in again", async () => {
    await request(app).put("/pin").set("x-user", "fatou").send({ pin: "123412" }).expect(204);
    expect((await post("/pin/code", {}).expect(200)).body).toEqual({ sentTo: "f***@example.com", waitSeconds: 60 });
    const code = lastCode();
    expect((await post("/pin/code", {}).expect(429)).body).toMatchObject({ sentTo: "f***@example.com", waitSeconds: 60 });
    expect((await post("/pin/code/check", { code: wrong(code) })).body).toEqual({ ok: false });
    expect((await post("/pin/code/check", { code })).body).toEqual({ ok: true });
    expect((await post("/pin/reset", { code, pin: "987698" })).body).toEqual({ ok: true });
    expect(await check("987698", "fatou")).toEqual({ ok: true });
    expect((await post("/pin/reset", { code, pin: "111111" })).body).toEqual({ ok: false, expired: true }); // once only
    expect(mails.at(-1)!.text).toContain("Your secret code was changed");
    await post("/pin/code", {}, "nomail").expect(400);
  });

  test("a code stops working after five wrong tries, and there are at most five an hour", async () => {
    const again = () => pool.query("update pin_codes set sent_at = now() - interval '2 minutes' where user_id = 'fatou'");
    await again();
    await post("/pin/code", {}).expect(200);
    const code = lastCode();
    for (let i = 0; i < 5; i++) await post("/pin/code/check", { code: wrong(code) }).expect(200);
    expect((await post("/pin/reset", { code, pin: "555555" })).body).toEqual({ ok: false, expired: true });
    expect(await check("987698", "fatou")).toEqual({ ok: true });
    await pool.query("update pin_codes set sends = 5 where user_id = 'fatou'");
    await again();
    await post("/pin/code", {}).expect(429);
  });

  test("each new code waits longer: 1 minute, then 3, then the hour", async () => {
    await pool.query("delete from code_sends; delete from pin_codes");
    const ask = () => post("/pin/code", {});
    const later = (minutes: number) => pool.query(`update pin_codes set sent_at = now() - interval '${minutes} minutes'`);
    expect((await ask().expect(200)).body.waitSeconds).toBe(60);
    await later(2);
    expect((await ask().expect(200)).body.waitSeconds).toBe(180);
    await later(2);
    expect((await ask().expect(429)).body.waitSeconds).toBeLessThanOrEqual(60);
    await later(4);
    expect((await ask().expect(200)).body.waitSeconds).toBeGreaterThan(3500); // three an hour per email
  });

  test("locks after 5 wrong tries, and a reset clears it", async () => {
    for (let i = 0; i < 5; i++) expect(await check("000000")).toEqual({ ok: false });
    expect((await check("123412")).waitSeconds).toBeGreaterThan(0);
    await request(app).delete("/pin").set("x-user", "awa").expect(204);
    expect((await request(app).get("/pin").set("x-user", "awa")).body).toEqual({ set: false, digits: null, approved: expect.any(Boolean) });
  });

  test("a changed PIN signs out the other devices only", async () => {
    await pool.query(`insert into "session" values ('here', 'sira'), ('there', 'sira'), ('mine', 'kaddy')`);
    const own = createApp({ pool, limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(), getUser: async () => ({ id: "sira", sessionId: "here", freshSignIn: true }) } as never);
    await request(own).put("/pin").send({ pin: "111111" }).expect(204);
    expect((await pool.query('select id from "session"')).rowCount).toBe(3); // a first PIN signs nobody out
    await request(own).put("/pin").send({ pin: "222222" }).expect(204);
    expect((await pool.query('select id from "session" order by id')).rows.map((r) => r.id)).toEqual(["here", "mine"]);
  });

  test("codes are limited per address and in total, whoever asks", async () => {
    await pool.query("delete from code_sends; update pricing_settings set codes_per_hour = 10");
    const alerts: string[] = [];
    const ask = (address: string) => allowCode(pool, address, (text) => void alerts.push(text));
    expect((await Promise.all([ask("a@example.com"), ask("A@example.com "), ask("a@example.com"), ask("a@example.com")])).filter(Boolean)).toHaveLength(3); // at the same moment
    for (let i = 0; i < 7; i++) expect(await ask(`+22087000000${i}`)).toBe(true);
    expect(await ask("new@example.com")).toBe(false);
    expect(alerts).toHaveLength(1);
  });

  test("the same alert email goes out three times an hour at most", async () => {
    await pool.query(`insert into "user" values ('sira', 'sira@example.com', true)`);
    const sent: string[] = [];
    const jobs: Promise<unknown>[] = [];
    const notify = makeNotify(pool, async (_to, m) => void sent.push(m.subject), (work) => void jobs.push(work));
    for (let i = 0; i < 6; i++) notify("sira", securityMessages.accountLocked("Phone"));
    notify("sira", securityMessages.accountUnlocked());
    await Promise.all(jobs);
    expect(sent.filter((s) => s === securityMessages.accountLocked("Phone").subject)).toHaveLength(3);
    expect(sent).toHaveLength(4);
  });
});
