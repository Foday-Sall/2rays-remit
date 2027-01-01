import { request as connect } from "node:http";
import type { AddressInfo } from "node:net";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createApp } from "../../src/app.ts";
import { migrate } from "../../src/db/migrate.ts";
import { givePin } from "../helpers/givePin.ts";
import { uploadSlots } from "../../src/middleware/uploadSlots.ts";
import { misuse } from "../../src/repositories/misuse.ts";
import { allowAlert } from "../../src/services/security/codeLimit.ts";
import { vault } from "../../src/services/security/vault.ts";
import { jpeg, png } from "../helpers/photos.ts";

const url = process.env.TEST_DATABASE_URL;

// What a thief or a bored stranger would try with an ordinary account.
describe.skipIf(!url)("abusing the features", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=abuse_test" });
  const app = createApp({
    pool, limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(), payments: { closeUnpaid: async () => "canceled" }, vault: vault("ab".repeat(32)),
    getUser: async (h: Record<string, unknown>) => (h["x-user"] ? { id: String(h["x-user"]), freshSignIn: true } : null),
  } as never);
  const person = async (id: string, email = `${id}@example.com`) => {
    await pool.query('insert into "user" values ($1, $2, true)', [id, email]);
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ($1, $1::text, 'Jallow', '1990-02-03')", [id]);
  };
  const ids = (user: string, idImage: string, selfie = jpeg()) => request(app).post("/kyc").set("x-user", user).send({ docType: "passport", idImage, selfie });

  beforeAll(async () => {
    await pool.query("drop schema if exists abuse_test cascade; create schema abuse_test");
    await migrate(pool);
    await pool.query('create table "user" (id text primary key, email text, "emailVerified" boolean); create table "session" ("userId" text); create table "account" ("userId" text); create table "verification" (identifier text)');
  });
  afterAll(() => pool.end());
  beforeEach(() => pool.query('delete from kyc_submissions; delete from transfers; delete from user_profiles; delete from "user"; delete from code_sends'));

  test("a file that only starts like a photo is refused, and so is a tiny file that opens into a giant picture", async () => {
    await person("sly");
    await ids("sly", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from("<?php system($_GET['x']); ?>")]).toString("base64")).expect(400);
    await ids("sly", Buffer.from("MZ not a photo").toString("base64")).expect(400);
    await ids("sly", png(60_000, 60_000)).expect(400);
    await ids("sly", jpeg(60_000, 60_000)).expect(400);
    await ids("sly", png(3000, 2000)).expect(201);
  });

  test("one person sends one set of photos at a time, and the server takes only a few sets at once", async () => {
    const server = app.listen(0);
    const open: ReturnType<typeof connect>[] = [];
    // Starts a big upload and never finishes it.
    const hang = (user: string) => new Promise<void>((done) => {
      const r = connect({ port: (server.address() as AddressInfo).port, path: "/kyc", method: "POST", headers: { "x-user": user, "content-type": "application/json", "content-length": 11_000_000 } });
      r.on("error", () => {});
      r.write("{", () => setTimeout(done, 150));
      open.push(r);
    });
    try {
      for (const id of ["a", "b", "c", "d", "e", "f", "late"]) await person(id);
      await hang("a");
      await ids("a", jpeg()).expect(429);
      for (const id of ["b", "c", "d", "e", "f"]) await hang(id);
      await ids("late", jpeg()).expect(503);
      open.forEach((r) => r.destroy());
      await new Promise((done) => setTimeout(done, 150));
      await ids("late", jpeg()).expect(201);
    } finally {
      open.forEach((r) => r.destroy());
      server.close();
    }
  });

  test("an upload whose sender already left takes no slot", () => {
    const slots = uploadSlots();
    let let_in = 0;
    const send = (user: string, closed: boolean) => slots({} as never, { closed, locals: { userId: user }, once: () => {}, status: () => ({ json: () => {} }) } as never, () => void let_in++);
    for (let i = 0; i < 10; i++) send(`gone${i}`, true);
    send("here", false);
    expect(let_in).toBe(1);
  });

  test("closing the account and coming back does not give new card tries", async () => {
    await person("one", "thief@example.com");
    await pool.query(
      "insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, card_tries) values (gen_random_uuid(), 'one', 'CREATED', 5000, 200, 5200, 3600, 72, 'wave', '+220877001234', 50)",
    );
    await request(app).delete("/account").set("x-user", "one").expect(204);
    await person("two", "Thief@example.com");
    expect(await misuse(pool, "two")).toMatch(/Too many cards/);
    await person("stranger");
    expect(await misuse(pool, "stranger")).toBeNull();
    await pool.query("update code_sends set sent_at = now() - interval '25 hours'");
    expect(await misuse(pool, "two")).toBeNull();
  });

  test("one person cannot fill the database with transfers they never pay", async () => {
    await person("filler");
    await givePin(pool, "filler");
    await pool.query("insert into kyc_submissions (user_id, doc_type, id_image, selfie, status) values ('filler', 'passport', 'x', 'x', 'approved')");
    const start = () => request(app).post("/transfers").set("x-user", "filler").send({ sendUsd: 50, channel: "wave", phoneNumber: "+220877001234", recipientName: "Binta" });
    for (let i = 0; i < 50; i++) await start().expect(201);
    expect((await start().expect(400)).body.error).toMatch(/tomorrow/);
  });

  test("alerts for one person do not wait for another person's", async () => {
    const db = await pool.connect();
    try {
      await db.query("begin");
      await db.query("select pg_advisory_xact_lock(hashtext('code_sends'))"); // someone is being sent a code
      expect(await Promise.race([allowAlert(pool, "a@example.com", "x"), new Promise((done) => setTimeout(done, 1000, "stuck"))])).toBe(true);
    } finally {
      await db.query("rollback");
      db.release();
    }
  });
});
