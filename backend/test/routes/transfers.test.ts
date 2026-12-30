import type { Express } from "express";
import pg from "pg";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Payments } from "../../src/clients/stripe.ts";
import { PayoutError, type PayoutClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { payoutService } from "../../src/services/payout.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("transfers with a real database", () => {
  const pool = new pg.Pool({ connectionString: url });
  const quiet = { warn() {}, error() {} } as unknown as Console;
  const refunds: string[] = [];
  const mails: string[] = [];
  const payments: Payments = {
    createPaymentIntent: async (t) => ({ id: `pi_${t.id.slice(0, 8)}`, clientSecret: "secret_x" }),
    check: async (pi) => {
      const { rows } = await pool.query("select id, total_cents from transfers where stripe_payment_intent_id = $1", [pi]);
      return { status: "succeeded", amountCents: Number(rows[0].total_cents), currency: "usd", transferId: rows[0].id, feeCents: null };
    },
    closeUnpaid: vi.fn(async () => "canceled"),
    refund: async (t) => { refunds.push(t.id); },
    list: async () => ({ payments: [], next: null }), balance: vi.fn(), dispute: vi.fn(), recentDisputes: async () => [],
    verifyWebhook: (payload, sig) => (sig === "good" ? JSON.parse(payload) : null),
  };
  let payout: PayoutClient;
  let api: Express;
  let service: ReturnType<typeof payoutService>;

  const wallet = { sendUsd: 50, channel: "wave", phoneNumber: "+220877001234", recipientName: "Binta" };
  const create = (user = "u1", body: object = wallet) => request(api).post("/transfers").set("x-user", user).send(body);
  async function pay(id: string) {
    await request(api).post(`/transfers/${id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    const { rows } = await pool.query("select stripe_payment_intent_id as pi from transfers where id = $1", [id]);
    await request(api).post("/webhooks/stripe").set("Stripe-Signature", "good").set("content-type", "application/json")
      .send(JSON.stringify({ type: "payment_intent.succeeded", paymentIntentId: rows[0].pi }));
    await new Promise((done) => setTimeout(done, 100)); // Stripe is answered before the payout goes out
  }
  const statusOf = async (id: string) => (await pool.query("select status from transfers where id = $1", [id])).rows[0].status;
  const adminSend = (id: string, key: string) => request(api).post(`/admin/transfers/${id}/send`).set("x-admin-key", key);

  beforeAll(async () => {
    await pool.query("drop table if exists transfer_events, transfers, pricing_settings, user_profiles, user_pins, user_devices, device_locks, telegram_admins, kyc_submissions, blocked_users, customer_limits, disputes, admin_payouts, admin_audit, pin_codes, schema_migrations; drop function if exists log_transfer_event");
    await migrate(pool);
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ('u1', 'Awa', 'Jallow', '1990-02-03'), ('u2', 'Modou', 'Sarr', '1990-02-03')");
  });
  afterAll(() => pool.end());
  beforeEach(async () => {
    refunds.length = 0;
    await pool.query("delete from transfers");
    payout = { send: vi.fn(async () => ({ id: "po_1", status: "pending" })), get: vi.fn(async () => ({ id: "po_1", status: "succeeded" })), findByTransfer: vi.fn(async () => null) };
    mails.length = 0;
    service = payoutService(pool, payments, payout, quiet, undefined, (user, m) => void mails.push(`${user}: ${m.subject}`));
    api = createApp({
      pool, payments, payouts: service, requirePhoneVerified: true, adminKey: "admin-test-key",
      getUser: async (h) => (h["x-user"] ? { id: String(h["x-user"]), phoneVerified: h["x-phone"] !== "no" } : null),
    });
  });

  test("the sender is emailed once for the payment and once when it arrives", async () => {
    payout.send = vi.fn(async () => ({ id: "po_1", status: "succeeded" }));
    const { body } = await create().expect(201);
    await pay(body.id);
    await pay(body.id); // Stripe repeating itself must not write again
    expect(mails).toEqual(["u1: We have your payment", "u1: D " + body.receiveGmd.toLocaleString("en-US") + " delivered"]);
  });

  test("legal details are saved once and only for adults", async () => {
    const put = (birthDate: string) => request(api).put("/profile").set("x-user", "p1").set("x-phone", "no").send({ firstName: "Awa", lastName: "Jallow", birthDate });
    expect((await put("2020-01-01")).body.error).toBe("You must be 18 or older to send money.");
    expect((await put("1990-02-30")).status).toBe(400);
    expect((await put("1990-02-03")).status).toBe(204);
    expect((await request(api).get("/profile").set("x-user", "p1")).body.name).toBe("Awa Jallow");
    expect((await request(api).get("/profile")).status).toBe(401);
  });

  test("pricing and quote are public", async () => {
    expect((await request(api).get("/pricing")).body.rate).toBe(72);
    expect((await request(api).get("/quote?sendUsd=50")).body.totalCents).toBe(5315);
  });

  test("bad shapes get a plain sentence, not a crash", async () => {
    expect((await create("u1", { ...wallet, sendUsd: "abc" })).body.error).toBe("Enter an amount to send.");
    expect((await create("u1", { ...wallet, channel: undefined })).body.error).toBe("Choose a wallet or bank.");
    expect((await create("u1", { ...wallet, channel: "crypto" })).body.error).toBe("Choose a wallet or bank.");
    const { id } = (await create()).body;
    expect((await request(api).post(`/transfers/${id}/payment-intent`).set("x-user", "u1").send({})).body.error).toBe("Payment method missing.");
  });

  test("the same Idempotency-Key makes one transfer, even when sent twice", async () => {
    const send = () => request(api).post("/transfers").set("x-user", "u1").set("Idempotency-Key", "tap-1").send(wallet);
    const [first, second] = [await send(), await send()];
    expect(first.status).toBe(201);
    expect(second.body.id).toBe(first.body.id);
    const { rows } = await pool.query("select count(*)::int as n from transfers where user_id = 'u1'");
    expect(rows[0].n).toBe(1);
  });

  test("sending is rate limited to 10 a minute per user, polling is not", async () => {
    const results = [];
    for (let i = 0; i < 11; i++) results.push((await create()).status);
    expect(results.slice(-1)[0]).toBe(429);
    expect((await create("u2")).status).toBe(201);
    expect((await request(api).get("/transfers/none").set("x-user", "u1")).status).toBe(404);
  });

  test("only new QCell and Africell numbers are accepted", async () => {
    const tryNumber = async (phoneNumber: string) => (await create("u1", { ...wallet, phoneNumber })).status;
    expect([await tryNumber("+220831234567"), await tryNumber("+220871234567")]).toEqual([201, 201]);
    for (const bad of ["+2207001234", "+2208712345", "+220891234567", "+220861234567", "+16465550134"]) expect(await tryNumber(bad)).toBe(400);
  });

  test("a bank transfer needs only the account number, and a named bank must be one we know", async () => {
    const bank = { sendUsd: 50, channel: "bank", accountNumber: "1234567890" };
    expect((await create("u1", bank)).status).toBe(201);
    expect((await create("u1", { ...bank, bankName: "Nowhere Bank" })).body.error).toBe("Choose a bank.");
    expect((await create("u1", { ...bank, bankName: "Orabank" })).status).toBe(201);
  });

  test("history shows the sender's own paid transfers only", async () => {
    const { id } = (await create()).body;
    await create();
    await pay(id);
    const list = async (user: string) => (await request(api).get("/transfers").set("x-user", user)).body;
    expect(await list("u1")).toMatchObject([{ id, channel: "wave", phoneNumber: "+220877001234", recipientName: "Binta" }]);
    expect(await list("u2")).toEqual([]);
  });

  test("transfers need a signed-in user", async () => {
    expect((await request(api).post("/transfers").send({})).status).toBe(401);
  });

  test("no transfer without a legal name and date of birth", async () => {
    const res = await create("no-profile");
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/legal name/);
  });

  test("an unpaid transfer is closed after an hour and cannot be paid", async () => {
    const { body } = await create();
    await request(api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    await service.retryStuck();
    expect(await statusOf(body.id)).toBe("CREATED"); // too early
    await pool.query("update transfers set updated_at = now() - interval '61 minutes'");
    await service.retryStuck();
    expect(await statusOf(body.id)).toBe("EXPIRED");
    const late = await request(api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    expect(late.body.error).toMatch(/expired/);
  });

  test("a payment whose webhook never came is still sent, once", async () => {
    const { body } = await create();
    await request(api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    await pool.query("update transfers set updated_at = now() - interval '61 minutes'");
    vi.mocked(payments.closeUnpaid).mockResolvedValueOnce("succeeded");
    await service.retryStuck();
    await service.retryStuck();
    expect(payout.send).toHaveBeenCalledTimes(1);
    expect(await statusOf(body.id)).toBe("PAYOUT_PENDING");
  });

  test("broken requests get a 4xx, not a crash", async () => {
    expect((await request(api).post("/webhooks/stripe")).status).toBe(400);
    expect((await request(api).get("/transfers/%E0").set("x-user", "u1")).status).toBe(400);
    expect((await create("u1", { ...wallet, recipientName: "x".repeat(200_000) })).status).toBe(413);
  });

  test("an unverified phone cannot start a transfer", async () => {
    expect((await create("u1").set("x-phone", "no")).status).toBe(403);
  });

  test("the server prices the transfer and ignores amounts from the app", async () => {
    const res = await create("u1", { ...wallet, totalCents: 1, receiveGmd: 99999 });
    expect(res.body).toMatchObject({ status: "CREATED", totalCents: 5315, receiveGmd: 3600 });
  });

  test("bad recipients are refused with a plain sentence", async () => {
    const res = await create("u1", { ...wallet, phoneNumber: "+1555" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Gambian number/);
  });

  test("another user cannot see or pay someone's transfer", async () => {
    const { body } = await create("u1");
    expect((await request(api).get(`/transfers/${body.id}`).set("x-user", "u2")).status).toBe(404);
    expect((await request(api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u2").send({ paymentMethodId: "pm" })).status).toBe(404);
  });

  test("an old price cannot be paid later", async () => {
    const { body } = await create();
    await pool.query("update transfers set created_at = now() - interval '31 minutes'");
    const res = await request(api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/expired/);
  });

  test("a bad Stripe signature changes nothing", async () => {
    expect((await request(api).post("/webhooks/stripe").set("Stripe-Signature", "bad").send("{}")).status).toBe(400);
  });

  test("a paid transfer is sent once, even if the webhook repeats", async () => {
    const { body } = await create();
    await pay(body.id);
    await pay(body.id);
    expect(payout.send).toHaveBeenCalledTimes(1);
    expect(await statusOf(body.id)).toBe("PAYOUT_PENDING");
  });

  test("Waychit webhook reads the status back before delivering", async () => {
    const { body } = await create();
    await pay(body.id);
    const res = await request(api).post("/webhooks/waychit").send({ data: { id: "po_1" } });
    expect(res.status).toBe(200);
    expect(await statusOf(body.id)).toBe("DELIVERED");
  });

  test("an empty payout balance leaves the transfer PAID for the retry job", async () => {
    payout.send = vi.fn(async () => { throw new PayoutError(400, "Insufficient balance"); });
    const { body } = await create();
    await pay(body.id);
    expect(await statusOf(body.id)).toBe("PAID");
    expect(refunds).toEqual([]);
  });

  test("a rejected destination refunds the card", async () => {
    payout.send = vi.fn(async () => { throw new PayoutError(400, "Invalid phone number"); });
    const { body } = await create();
    await pay(body.id);
    expect(await statusOf(body.id)).toBe("REFUNDED");
    expect(refunds).toEqual([body.id]);
  });

  test("admin send needs the key and only works on a paid, unsent transfer", async () => {
    payout.send = vi.fn(async () => { throw new PayoutError(400, "Insufficient balance"); });
    const { body } = await create();
    await pay(body.id);
    expect((await adminSend(body.id, "wrong")).status).toBe(404);
    payout.send = vi.fn(async () => ({ id: "po_9", status: "succeeded" }));
    expect((await adminSend(body.id, "admin-test-key")).body.status).toBe("DELIVERED");
    expect((await adminSend(body.id, "admin-test-key")).status).toBe(400);
  });

  const startPaying = (id: string, user = "u1") => request(api).post(`/transfers/${id}/payment-intent`).set("x-user", user).send({ paymentMethodId: "pm_1" });
  const limits = (set: string) => pool.query(`update pricing_settings set ${set}`);
  const mine = async (user = "u1") => (await request(api).get("/transfers/limits").set("x-user", user)).body;

  describe("limits", () => {
    beforeEach(() => limits("max_usd = 100, daily_usd = 120, monthly_usd = 200"));
    afterEach(async () => { await limits("max_usd = 1000, daily_usd = 1000, monthly_usd = 3000"); await pool.query("delete from customer_limits"); });

    test("each send, 24 hours and 30 days are counted for each person alone", async () => {
      expect(await mine()).toEqual({ maxUsd: 100, dailyUsd: 120, monthlyUsd: 200, leftUsd: 100 });
      expect((await create("u1", { ...wallet, sendUsd: 101 })).body.error).toBe("Amount must be between $5 and $100");
      const { body } = await create("u1", { ...wallet, sendUsd: 100 });
      await pay(body.id);
      expect((await mine()).leftUsd).toBe(20);
      expect((await create()).body.error).toBe("You can send $20 more for now. Your limit is $120 in 24 hours.");
      expect((await create("u2")).status).toBe(201);
      await pool.query("update transfers set created_at = now() - interval '25 hours' where id = $1", [body.id]);
      const second = await create("u1", { ...wallet, sendUsd: 100 });
      await pay(second.body.id);
      expect((await create()).body.error).toBe("You reached your limit of $200 in 30 days. Try again later.");
      await pool.query("update transfers set created_at = now() - interval '31 days'");
      expect((await create()).status).toBe(201);
    });

    test("a refunded transfer does not use up the limit", async () => {
      await pay((await create("u1", { ...wallet, sendUsd: 100 })).body.id);
      await pool.query("update transfers set status = 'REFUNDED'");
      expect((await mine()).leftUsd).toBe(100);
    });

    test("one person can have a higher or lower limit than everyone", async () => {
      await pool.query("insert into customer_limits (user_id, max_usd, daily_usd, updated_by) values ('u1', 200, 200, 'boss'), ('u2', 20, null, 'boss')");
      expect(await mine()).toEqual({ maxUsd: 200, dailyUsd: 200, monthlyUsd: 200, leftUsd: 200 });
      expect((await create("u1", { ...wallet, sendUsd: 200 })).status).toBe(201);
      expect((await create("u2")).body.error).toBe("Amount must be between $5 and $20");
    });

    test("several payments opened together cannot get past the limit", async () => {
      const ids = [];
      for (let i = 0; i < 4; i++) ids.push((await create("u1", { ...wallet, sendUsd: 100 })).body.id);
      vi.mocked(payments.closeUnpaid).mockResolvedValue("processing"); // the earlier one is being paid at this moment
      const answers = await Promise.all(ids.map((id) => startPaying(id)));
      vi.mocked(payments.closeUnpaid).mockResolvedValue("canceled");
      expect(answers.filter((r) => r.status === 200)).toHaveLength(1);
      expect(answers.find((r) => r.status !== 200)!.body.error).toMatch(/still being finished/);
    });

    test("a payment the person walked away from is closed and does not use the limit", async () => {
      const [first, second] = [(await create("u1", { ...wallet, sendUsd: 100 })).body.id, (await create("u1", { ...wallet, sendUsd: 100 })).body.id];
      await startPaying(first).expect(200);
      await startPaying(first).expect(200); // a second card for the same transfer
      await startPaying(second).expect(200);
      expect([await statusOf(first), await statusOf(second)]).toEqual(["EXPIRED", "CREATED"]);
    });

    test("a limit lowered after the transfer was made still holds at payment", async () => {
      const { id } = (await create("u1", { ...wallet, sendUsd: 100 })).body;
      await limits("max_usd = 60");
      expect((await startPaying(id)).body.error).toBe("The most you can send at once is $60.");
    });
  });

  test("retry job pays a stuck transfer once the balance is topped up", async () => {
    payout.send = vi.fn(async () => { throw new PayoutError(400, "Insufficient balance"); });
    const { body } = await create();
    await pay(body.id);
    await pool.query("update transfers set updated_at = now() - interval '5 minutes'");
    payout.send = vi.fn(async () => ({ id: "po_2", status: "succeeded" }));
    await service.retryStuck();
    expect(await statusOf(body.id)).toBe("DELIVERED");
  });
});
