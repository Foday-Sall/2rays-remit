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
  const app = createApp({ pool, notify, getUser: async (h: Record<string, unknown>) => (h["x-user"] ? { id: String(h["x-user"]), freshSignIn: true } : null) } as never);
  const phone = "a".repeat(32), thief = "b".repeat(32);
  const as = (r: request.Test, device?: string, user = "awa") => {
    r.set("x-user", user);
    return device ? r.set("x-device-id", device).set("x-device-name", `Phone ${device[0]}`) : r;
  };
  const pin = (device?: string, user?: string) => as(request(app).get("/pin"), device, user);
  const lock = (device: string, locked: boolean) => as(request(app).put("/devices/lock"), device).send({ locked });

  beforeAll(async () => {
    await pool.query("drop schema if exists device_test cascade; create schema device_test");
    for (const file of ["007_pin.sql", "010_devices.sql"]) await pool.query(await readFile(new URL(`../../migrations/${file}`, import.meta.url), "utf8"));
    await pool.query('create table "user" (id text primary key, email text)');
    await pool.query(`insert into "user" values ('awa', 'Awa@example.com')`);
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

  test("support can unlock a lost phone", async () => {
    await pin("d".repeat(32)).expect(403);
    expect(await unlockByEmail(pool, "nobody@example.com")).toBeNull();
    expect(await unlockByEmail(pool, "awa@EXAMPLE.com")).toBe("awa");
    await pin("d".repeat(32)).expect(200);
  });
});
