import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Payments } from "../../src/clients/stripe.ts";
import { PayoutError, type PayoutClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { payoutService } from "../../src/services/payout.ts";
import { vault } from "../../src/services/vault.ts";

const url = process.env.TEST_DATABASE_URL;
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString("base64");

describe.skipIf(!url)("ID checks and the admin dashboard", () => {
  // Its own schema, so it can run at the same time as the other files that use this database.
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=dashboard_test" });
  const quiet = { warn() {}, error() {} } as unknown as Console;
  const refunds: string[] = [];
  const mails: string[] = [];
  let payout: PayoutClient;
  let api: ReturnType<typeof createApp>;

  const payments = { refund: async (t: { id: string }) => void refunds.push(t.id) } as unknown as Payments;
  const as = (user: string) => ({ "x-user": user });
  const boss = { "x-user": "boss" };
  const sendIds = (user: string, idImage = jpeg) => request(api).post("/kyc").set(as(user)).send({ docType: "passport", idImage, selfie: jpeg });
  const send = (user: string) => request(api).post("/transfers").set(as(user)).send({ sendUsd: 50, channel: "wave", phoneNumber: "+220877001234" });
  const paidTransfer = async () => {
    const id = crypto.randomUUID();
    await pool.query("insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number) values ($1, 'u1', 'PAID', 5000, 200, 5200, 3600, 72, 'wave', '+220877001234')", [id]);
    return id;
  };
  const statusOf = async (id: string) => (await pool.query("select status, payout_id from transfers where id = $1", [id])).rows[0];

  beforeAll(async () => {
    await pool.query("drop schema if exists dashboard_test cascade; create schema dashboard_test");
    await pool.query('create table "user" (id text primary key, name text, email text, "emailVerified" boolean)');
    await pool.query(`insert into "user" (id, email) values ('u1', 'awa@example.com'), ('boss', 'boss@example.com')`);
    await migrate(pool);
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ('u1', 'Awa', 'Jallow', '1990-02-03')");
  });
  afterAll(() => pool.end());
  beforeEach(async () => {
    refunds.length = 0;
    mails.length = 0;
    await pool.query("delete from transfers; delete from kyc_submissions; delete from blocked_users; delete from admin_payouts; delete from admin_audit");
    payout = { send: vi.fn(async () => ({ id: "po_9", status: "succeeded" })), get: vi.fn(), findByTransfer: vi.fn(async () => null) } as unknown as PayoutClient;
    const notify = (user: string, m: { subject: string }) => void mails.push(`${user}: ${m.subject}`);
    api = createApp({
      pool, payments, payouts: payoutService(pool, payments, payout, quiet, undefined, notify), waychit: payout, notify, maxPayoutGmd: 10000,
      vault: vault("11".repeat(32)), adminEmails: ["boss@example.com"],
      getUser: async (h) => (h["x-user"] ? {
        id: String(h["x-user"]), phoneVerified: true, emailVerified: h["x-unproven"] !== "yes",
        email: h["x-user"] === "boss" ? "Boss@example.com" : "awa@example.com", signedInAt: h["x-stale"] ? 0 : Date.now(),
      } : null),
    });
  });

  test("a first send waits for an approved ID", async () => {
    expect((await send("u1")).body.code).toBe("KYC_REQUIRED");
    await sendIds("u1").expect(201);
    expect((await send("u1")).body.code).toBe("KYC_REQUIRED");
    await request(api).post("/admin/api/kyc/u1/approve").set(boss).expect(200);
    await send("u1").expect(201);
    expect(mails).toContain("u1: Your identity is verified");
  });

  test("photos are stored encrypted, shown only to an admin, and every look is recorded", async () => {
    await sendIds("u1").expect(201);
    const { rows } = await pool.query("select id_image from kyc_submissions");
    expect(rows[0].id_image.includes(Buffer.from(jpeg, "base64"))).toBe(false);
    await request(api).get("/admin/api/kyc/u1/id").set(as("u1")).expect(403);
    await request(api).get("/admin/api/kyc/u1/id").expect(401);
    const photo = await request(api).get("/admin/api/kyc/u1/id").set(boss).expect(200);
    expect(photo.headers["content-type"]).toContain("image/jpeg");
    expect(Buffer.from(photo.body).toString("base64")).toBe(jpeg);
    expect((await request(api).get("/admin/api/audit").set(boss)).body[0].action).toBe("view-id");
  });

  test("only a photo is taken, an approved ID cannot be replaced, a rejected one can", async () => {
    expect((await sendIds("u1", Buffer.from("<script>").toString("base64"))).status).toBe(400);
    await sendIds("u1").expect(201);
    expect((await sendIds("u1")).status).toBe(400);
    await request(api).post("/admin/api/kyc/u1/reject").set(boss).send({}).expect(400);
    await request(api).post("/admin/api/kyc/u1/reject").set(boss).send({ reason: "Too blurry" }).expect(200);
    expect((await request(api).get("/kyc").set(as("u1"))).body).toEqual({ status: "rejected", reason: "Too blurry" });
    await sendIds("u1").expect(201);
  });

  test("the dashboard shuts out everyone but a fresh, Google-proven admin", async () => {
    await request(api).get("/admin/api/summary").expect(401);
    await request(api).get("/admin/api/summary").set(as("u1")).expect(403);
    await request(api).get("/admin/api/summary").set(boss).set("x-unproven", "yes").expect(403);
    await request(api).get("/admin/api/summary").set(boss).set("x-stale", "1").expect(401);
    await request(api).get("/admin/api/summary").set(boss).expect(200);
  });

  test("a blocked account cannot send", async () => {
    await sendIds("u1");
    await request(api).post("/admin/api/kyc/u1/approve").set(boss).expect(200);
    await request(api).post("/admin/api/customers/u1/block").set(boss).expect(200);
    expect((await send("u1")).body.code).toBe("BLOCKED");
    await request(api).post("/admin/api/customers/u1/unblock").set(boss).expect(200);
    await send("u1").expect(201);
  });

  test("marking a transfer as sent by hand needs a receipt, and one receipt closes one transfer", async () => {
    const [a, b] = [await paidTransfer(), await paidTransfer()];
    await request(api).post(`/admin/api/transfers/${a}/sent-by-hand`).set(boss).send({}).expect(400);
    await request(api).post(`/admin/api/transfers/${a}/sent-by-hand`).set(boss).send({ reference: "WAVE-123" }).expect(200);
    expect(await statusOf(a)).toEqual({ status: "DELIVERED", payout_id: "manual:WAVE-123" });
    await request(api).post(`/admin/api/transfers/${b}/sent-by-hand`).set(boss).send({ reference: "WAVE-123" }).expect(400);
    await request(api).post(`/admin/api/transfers/${a}/refund`).set(boss).send({ reason: "twice" }).expect(400);
    expect(refunds).toEqual([]);
  });

  test("nothing is paid or refunded by hand when Waychit already has the payout", async () => {
    const id = await paidTransfer();
    payout.findByTransfer = vi.fn(async () => ({ id: "po_old", status: "pending" }));
    await request(api).post(`/admin/api/transfers/${id}/refund`).set(boss).send({ reason: "stuck" }).expect(400);
    expect(refunds).toEqual([]);
    expect((await statusOf(id)).status).toBe("PAYOUT_PENDING");
  });

  test("with no working Waychit key an admin can still refund", async () => {
    const id = await paidTransfer();
    payout.findByTransfer = vi.fn(async () => { throw new PayoutError(401, "bad key"); });
    await request(api).post(`/admin/api/transfers/${id}/refund`).set(boss).send({ reason: "cannot deliver" }).expect(200);
    expect(refunds).toEqual([id]);
    expect((await statusOf(id)).status).toBe("REFUNDED");
  });

  test("a hand-made payout goes once, however often the button is pressed, and stays under the limit", async () => {
    const body = { id: crypto.randomUUID(), channel: "afrimoney", phoneNumber: "+220877001234", amountGmd: 500 };
    const post = (b: object) => request(api).post("/admin/api/payouts").set(boss).send(b);
    expect((await post(body).expect(200)).body.status).toBe("succeeded");
    await post(body).expect(200);
    expect(payout.send).toHaveBeenCalledTimes(1);
    await post({ ...body, amountGmd: 600 }).expect(400);
    await post({ ...body, id: crypto.randomUUID(), amountGmd: 20000 }).expect(400);
    await request(api).post("/admin/api/payouts").set(as("u1")).send(body).expect(403);
  });

  test("rates are saved as typed, and a typo is refused", async () => {
    const rates = { rate: 73, feePercent: 1, stripePercent: 2.9, stripeFlat: 0.3, payoutPercent: 1.6, minUsd: 5, maxUsd: 1000 };
    await request(api).put("/admin/api/pricing").set(boss).send({ ...rates, rate: 730 }).expect(400);
    await request(api).put("/admin/api/pricing").set(boss).send(rates).expect(200);
    const { body } = await request(api).get("/pricing").expect(200);
    expect([body.rate, body.profitPct]).toEqual([73, 0.01]);
  });

  test("customers show their own totals, without unpaid or refunded money", async () => {
    await paidTransfer();
    await paidTransfer();
    await pool.query("update transfers set status = 'REFUNDED' where id = $1", [await paidTransfer()]);
    await pool.query("update transfers set status = 'CREATED' where id = $1", [await paidTransfer()]);
    const { body } = await request(api).get("/admin/api/customers").set(boss).expect(200);
    expect(body.map((c: any) => [c.email, c.name, Number(c.transfers), Number(c.paid_cents)])).toEqual([["awa@example.com", "Awa Jallow", 3, 10400], ["boss@example.com", null, 0, 0]]);
  });
});
