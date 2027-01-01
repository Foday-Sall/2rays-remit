import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import { migrate } from "../../src/db/migrate.ts";
import { limitsOf } from "../../src/repositories/limits.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("closing an account", () => {
  // Its own schema, so test files can run side by side.
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=account_test" });
  const mails: string[] = [];
  let unpaid = "canceled";
  const app = createApp({
    pool, limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    payments: { closeUnpaid: async () => unpaid }, background: (work: Promise<unknown>) => void work, mail: async (to: string) => void mails.push(to),
    getUser: async (h: Record<string, unknown>) => (h["x-user"] ? { id: String(h["x-user"]), freshSignIn: !h["x-old"] } : null),
  } as never);
  const close = (user: string) => request(app).delete("/account").set("x-user", user);
  const count = async (table: string, column: string, user: string) => Number((await pool.query(`select count(*) from "${table}" where ${column} = $1`, [user])).rows[0].count);
  const person = async (id: string, first: string) => {
    await pool.query(`insert into "user" values ($1, $1 || '@example.com', true)`, [id]);
    await pool.query(`insert into "session" values ($1); `, [id]);
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ($1, $2, 'Jallow', '1990-02-03')", [id, first]);
    await pool.query("insert into user_pins (user_id, salt, pin_hash) values ($1, 's', 'h')", [id]);
    await pool.query("insert into kyc_submissions (user_id, doc_type, id_image, selfie) values ($1, 'passport', 'x', 'x')", [id]);
  };
  const transfer = (user: string, status: string, pi: string | null = null) => pool.query(
    "insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, stripe_payment_intent_id) values (gen_random_uuid(), $1, $2, 5000, 200, 5200, 3600, 72, 'wave', '+220877001234', $3)",
    [user, status, pi],
  );

  beforeAll(async () => {
    await pool.query("drop schema if exists account_test cascade; create schema account_test");
    await migrate(pool);
    await pool.query('create table "user" (id text primary key, email text, "emailVerified" boolean); create table "session" ("userId" text); create table "account" ("userId" text); create table "verification" (identifier text)');
  });
  afterAll(() => pool.end());

  test("deletes everything about someone who never sent money", async () => {
    await person("new", "Awa");
    await transfer("new", "EXPIRED");
    await transfer("new", "CREATED", "pi_open");
    await pool.query(`insert into "verification" values ('sign-in-otp-new@example.com')`);
    await request(app).delete("/account").set("x-user", "new").set("x-old", "1").expect(403);
    await close("new").expect(204);
    for (const table of ["transfers", "user_profiles", "user_pins", "kyc_submissions"]) expect(await count(table, "user_id", "new")).toBe(0);
    expect(await count("user", "id", "new")).toBe(0);
    expect(await count("session", '"userId"', "new")).toBe(0);
    expect(await count("verification", "identifier", "sign-in-otp-new@example.com")).toBe(0);
    await vi.waitFor(() => expect(mails).toContain("new@example.com"));
  });

  test("waits while money is still moving or a payment went through", async () => {
    await person("busy", "Binta");
    await transfer("busy", "PAID");
    await close("busy").expect(409);
    await person("paying", "Modou");
    await transfer("paying", "CREATED", "pi_paid");
    unpaid = "succeeded";
    await close("paying").expect(409);
    unpaid = "canceled";
    expect(await count("user", "id", "busy")).toBe(1);
    expect(await count("user", "id", "paying")).toBe(1);
  });

  test("keeps the money records, and they still count if the person comes back", async () => {
    await person("old", "Isatou");
    await transfer("old", "DELIVERED");
    await transfer("old", "EXPIRED");
    await close("old").expect(204);
    expect(await count("transfers", "user_id", "old")).toBe(1);
    expect(await count("user_profiles", "user_id", "old")).toBe(1);
    expect(await count("kyc_submissions", "user_id", "old")).toBe(0);
    await person("again", "isatou");
    expect((await limitsOf(pool, "again")).dayCents).toBe(5000);
    await person("other", "Fatou");
    expect((await limitsOf(pool, "other")).dayCents).toBe(0);
  });

  test("keeps a block when a blocked person closes the account", async () => {
    await person("bad", "Lamin");
    await pool.query("insert into blocked_users (user_id, blocked_by) values ('bad', 'boss')");
    await close("bad").expect(204);
    expect(await count("user_profiles", "user_id", "bad")).toBe(1);
  });

  test("a limit an admin lowered follows the person to a new account, a raised one does not", async () => {
    await person("low", "Ebrima");
    await pool.query("insert into customer_limits (user_id, daily_usd, updated_by) values ('low', 20, 'boss')");
    await close("low").expect(204);
    await person("low2", "ebrima");
    expect(await limitsOf(pool, "low2")).toMatchObject({ dailyCents: 2000, carried: true });
    await pool.query("insert into customer_limits (user_id, daily_usd, updated_by) values ('low2', 300, 'boss')");
    expect(await limitsOf(pool, "low2")).toMatchObject({ dailyCents: 30000, carried: false });
    await person("high", "Kaddy");
    await pool.query("insert into customer_limits (user_id, daily_usd, updated_by) values ('high', 90000, 'boss')");
    await close("high").expect(204);
    expect(await count("user_profiles", "user_id", "high")).toBe(0);
    expect(await count("customer_limits", "user_id", "high")).toBe(0);
  });
});
