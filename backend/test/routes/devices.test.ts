import { readFile } from "node:fs/promises";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createApp } from "../../src/app.ts";
import { unlockByEmail } from "../../src/repositories/devices.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Device lock with a real database", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=device_test" });
  const mails: string[] = [];
  const notify = (user: string, m: { subject: string }) => void mails.push(`${user}: ${m.subject}`);
  const app = createApp({ pool, notify, getUser: async (h: Record<string, unknown>) => (h["x-user"] ? { id: String(h["x-user"]), freshSignIn: !h["x-old"], sessionId: h["x-session"] } : null) } as never);
  const phone = "a".repeat(32), thief = "b".repeat(32);
  const as = (r: request.Test, device?: string, user = "awa") => {
    r.set("x-user", user);
    return device ? r.set("x-device-id", device).set("x-device-name", `Phone ${device[0]}`) : r;
  };
  const pin = (device?: string, user?: string) => as(request(app).get("/pin"), device, user);
  const lock = (device: string, locked: boolean) => as(request(app).put("/devices/lock"), device).send({ locked });

  beforeAll(async () => {
    await pool.query("drop schema if exists device_test cascade; create schema device_test");
    for (const file of ["007_pin.sql", "010_devices.sql", "029_six_digit_pins.sql", "033_pin_to_send.sql", "034_six_digits_only.sql"]) await pool.query(await readFile(new URL(`../../migrations/${file}`, import.meta.url), "utf8"));
    await pool.query('create table "user" (id text primary key, email text)');
    await pool.query('create table "session" (id text primary key, "userId" text)');
    await pool.query(`insert into "user" values ('awa', 'awa@example.com')`);
  });
  afterAll(() => pool.end());

  test("any device works until the account is locked", async () => {
    await pin(phone).expect(200);
    await pin(thief).expect(200);
    await pin().expect(200);
  });

  test("locking shuts out every other device, and old apps that name none", async () => {
    expect((await lock(phone, true).expect(200)).body).toMatchObject({ locked: true, lockedHere: true });
    await pin(phone).expect(200);
    expect((await pin(thief).expect(403)).body.code).toBe("DEVICE_LOCKED");
    await pin("c".repeat(32)).expect(403);
    await pin().expect(403);
    await pin(phone, "modou").expect(200); // someone else's account is untouched
  });

  test("a shut out device cannot unlock, approve itself or see the others", async () => {
    await lock(thief, false).expect(403);
    await lock(thief, true).expect(403);
    const { body } = await as(request(app).get("/devices"), thief).expect(200);
    expect(body.devices).toHaveLength(1);
    await as(request(app).post(`/devices/${body.devices[0].ref}/approve`), thief).expect(403);
    await pin(thief).expect(403);
  });

  test("the locked phone approves a new one", async () => {
    const { body } = await as(request(app).get("/devices"), phone).expect(200);
    expect(JSON.stringify(body)).not.toContain(thief); // ids are secrets
    const waiting = body.devices.find((d: { name: string }) => d.name === "Phone b");
    expect(waiting.approved).toBe(false);
    await as(request(app).post(`/devices/${waiting.ref}/approve`), phone).expect(200);
    await pin(thief).expect(200);
    await lock(thief, false).expect(403); // approved is still not the holder
  });

  test("the owner is told about each new device and lock change", () => {
    expect(mails).toEqual([
      "awa: New sign-in to your account",
      "awa: Your account is locked to one phone",
      "awa: A new phone is waiting",
      "awa: You approved a new phone",
    ]);
  });

  const fill = (user: string, approved: boolean, seen: string) => pool.query(
    `insert into user_devices (user_id, device_id, name, approved, last_seen) select $1, 'old-device-00000-' || g, 'Old', $2, now() - $3::interval from generate_series(1, 19) g`, [user, approved, seen]);

  test("a full list still lets the owner hear about a new phone and approve it", async () => {
    await pin(phone, "musa").expect(200);
    await fill("musa", true, "40 days");
    await as(request(app).put("/devices/lock"), phone, "musa").send({ locked: true }).expect(200);
    mails.length = 0;
    await pin(thief, "musa").expect(403);
    expect(mails).toEqual(["musa: A new phone is waiting"]);
    const { body } = await as(request(app).get("/devices"), phone, "musa").expect(200);
    expect(body.devices.map((d: { name: string }) => d.name).sort()).toEqual(["Phone a", "Phone b"]);
  });

  test("phones that are still in use are never pushed out by made-up ones", async () => {
    await pin(phone, "isatou").expect(200);
    await fill("isatou", true, "2 days");
    await pin(thief, "isatou").expect(200);
    const { rows } = await pool.query("select count(*)::int as n from user_devices where user_id = 'isatou' and name = 'Old'");
    expect(rows[0].n).toBe(19);
  });

  test("a copied session that hides its device is noticed too, and a locked account refuses it", async () => {
    await pin(phone, "ebrima").expect(200);
    mails.length = 0;
    const hidden = () => as(request(app).get("/pin"), undefined, "ebrima").set("x-session", "s1");
    await hidden().expect(200);
    await hidden().expect(200);
    expect(mails).toEqual(["ebrima: New sign-in to your account"]);
    await as(request(app).put("/devices/lock"), phone, "ebrima").send({ locked: true }).expect(200);
    await hidden().expect(403);
  });

  test("a stolen old sign-in cannot lock the owner out from a new phone", async () => {
    const lockOld = (device: string) => as(request(app).put("/devices/lock"), device, "fanta").set("x-old", "1").send({ locked: true });
    await pin(phone, "fanta").expect(200);
    await pool.query("update user_devices set first_seen = now() - interval '9 days' where user_id = 'fanta'");
    await pin(thief, "fanta").expect(200);
    expect((await lockOld(thief).expect(403)).body.error).toMatch(/sign in again/);
    await pin(phone, "fanta").expect(200);
    await lockOld(phone).expect(403); // however long it has known the account
    expect((await lock(phone, true).set("x-user", "fanta").expect(200)).body.lockedHere).toBe(true);
  });

  test("the lock cannot be switched endlessly, since each change writes an email", async () => {
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await as(request(app).put("/devices/lock"), phone, "omar").send({ locked: i % 2 === 0 })).status;
    expect(last).toBe(429);
  });

  test("support can unlock a lost phone", async () => {
    await pin("d".repeat(32)).expect(403);
    expect(await unlockByEmail(pool, "nobody@example.com")).toBeNull();
    expect(await unlockByEmail(pool, "awa@EXAMPLE.com")).toBe("awa");
    await pin("d".repeat(32)).expect(200);
  });
});
