import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Payments } from "../../src/clients/stripe.ts";
import { PayoutError, type PayoutClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { disputeService } from "../../src/services/disputes.ts";
import { payoutService } from "../../src/services/payout.ts";
import { vault } from "../../src/services/vault.ts";

const url = process.env.TEST_DATABASE_URL;
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString("base64");

describe.skipIf(!url)("ID checks and the admin dashboard", () => {
  // Its own schema, so test files can run side by side.
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=dashboard_test" });
  const quiet = { warn() {}, error() {} } as unknown as Console;
  const refunds: string[] = [];
  const mails: string[] = [];
  let payout: PayoutClient;
  const told: string[] = [];
  let api: ReturnType<typeof createApp>;

  let bank = { status: "needs_response" }; // what Stripe says about the dispute right now
  const dispute = async (id: string) => ({ id, paymentIntentId: "pi_bad", amountCents: 5200, currency: "usd", reason: "fraudulent", dueBy: "2027-01-08T00:00:00.000Z", createdAt: "2026-12-30T00:00:00.000Z", ...bank });
  const payments = {
    refund: async (t: { id: string }) => void refunds.push(t.id), dispute, recentDisputes: async () => [await dispute("dp_1")],
    verifyWebhook: (payload: string, sig: string) => (sig === "good" ? JSON.parse(payload) : null),
    list: vi.fn(async () => ({ next: "ch_1", payments: [{ id: "ch_1", paymentIntentId: "pi_bad", status: "succeeded", amountCents: 5200 }, { id: "ch_2", paymentIntentId: null, status: "failed", amountCents: 100 }] })),
    balance: vi.fn(async () => ({ test: true, availableCents: 1, pendingCents: 2, payouts: [] })),
  } as unknown as Payments;
  const disputes = disputeService(pool, payments, (text) => void told.push(text));
  const as = (user: string) => ({ "x-user": user });
  const boss = { "x-user": "boss" };
  const sendIds = (user: string, idImage = jpeg) => request(api).post("/kyc").set(as(user)).send({ docType: "passport", idImage, selfie: jpeg });
  const send = (user: string) => request(api).post("/transfers").set(as(user)).send({ sendUsd: 50, channel: "wave", phoneNumber: "+220877001234" });
  const paidTransfer = async (live = true) => {
    const id = crypto.randomUUID();
    await pool.query("insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, live) values ($1, 'u1', 'PAID', 5000, 200, 5200, 3600, 72, 'wave', '+220877001234', $2)", [id, live]);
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
    mails.length = told.length = 0;
    bank = { status: "needs_response" };
    await pool.query("delete from disputes; delete from customer_limits; update pricing_settings set max_payout_gmd = 10000, block_on_dispute = true");
    await pool.query("delete from transfers; delete from kyc_submissions; delete from blocked_users; delete from admin_payouts; delete from admin_audit");
    payout = { send: vi.fn(async () => ({ id: "po_9", status: "succeeded" })), get: vi.fn(), findByTransfer: vi.fn(async () => null) } as unknown as PayoutClient;
    const notify = (user: string, m: { subject: string }) => void mails.push(`${user}: ${m.subject}`);
    api = createApp({
      pool, payments, payouts: payoutService(pool, payments, payout, quiet, undefined, notify), waychit: payout, notify, disputes, tell: (text) => void told.push(text),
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
    expect(told).toEqual(["Payout by hand from boss@example.com\nD 500 to afrimoney ...234\nWaychit says: succeeded"]);
    await post({ ...body, amountGmd: 600 }).expect(400);
    await post({ ...body, id: crypto.randomUUID(), amountGmd: 20000 }).expect(400);
    await request(api).post("/admin/api/payouts").set(as("u1")).send(body).expect(403);
  });

  test("a Zelle payment is written down and pays out once", async () => {
    const zelle = { channel: "wave", phoneNumber: "+220877001234", amountGmd: 3400, paidBy: "zelle", receivedUsd: "50", senderName: "Awa Jallow", paymentRef: "BACabc123" };
    const post = (b: object) => request(api).post("/admin/api/payouts").set(boss).send({ id: crypto.randomUUID(), ...b });
    expect((await post({ ...zelle, paymentRef: "" })).body.error).toBe("Enter the Zelle confirmation number.");
    expect((await post({ ...zelle, senderName: "" })).body.error).toMatch(/name of the person/);
    expect((await post({ ...zelle, receivedUsd: undefined })).body.error).toMatch(/dollars you received/);
    // Waychit refuses the first try, so the same Zelle payment may be used again.
    vi.mocked(payout.send).mockRejectedValueOnce(new PayoutError(400, "Insufficient balance"));
    const id = crypto.randomUUID();
    expect((await post({ ...zelle, id })).body.status).toBe("failed");
    expect((await post(zelle)).body).toMatchObject({ status: "succeeded", paid_by: "zelle", received_cents: "5000", sender_name: "Awa Jallow" });
    expect((await post({ ...zelle, paymentRef: "bacABC123" })).body.error).toMatch(/already used/);
    expect((await post({ ...zelle, id })).body.error).toMatch(/Start a new one/);
    expect(payout.send).toHaveBeenCalledTimes(2);
  });

  test("a hand-made payout that is still going is finished by Waychit's notice", async () => {
    vi.mocked(payout.send).mockResolvedValueOnce({ id: "po_slow", status: "pending" });
    await request(api).post("/admin/api/payouts").set(boss).send({ id: crypto.randomUUID(), channel: "wave", phoneNumber: "+220877001234", amountGmd: 100 }).expect(200);
    vi.mocked(payout.get).mockResolvedValueOnce({ id: "po_slow", status: "succeeded" });
    await request(api).post("/webhooks/waychit").send({ data: { id: "po_slow" } }).expect(200);
    expect((await request(api).get("/admin/api/payouts").set(boss)).body[0].status).toBe("succeeded");
  });

  test("Send now on a test payment sends nothing", async () => {
    const id = await paidTransfer(false);
    expect((await request(api).post(`/admin/api/transfers/${id}/send`).set(boss).expect(200)).body.status).toBe("PAID");
    expect(payout.send).not.toHaveBeenCalled();
  });

  test("rates are saved as typed, and a typo is refused", async () => {
    const rates = { rate: 73, feePercent: 1, stripePercent: 2.9, stripeFlat: 0.3, payoutPercent: 1.6, minUsd: 5, maxUsd: 1000, dailyUsd: 900, monthlyUsd: 2000, maxPayoutGmd: 10000, blockOnDispute: false, codesPerAddress: 3, codesPerHour: 200 };
    await request(api).put("/admin/api/pricing").set(boss).send({ ...rates, rate: 730 }).expect(400);
    await request(api).put("/admin/api/pricing").set(boss).send(rates).expect(200);
    expect(told[0]).toMatch(/^Settings changed by boss@example.com\nRate 72 to 73\n/);
    await request(api).put("/admin/api/pricing").set(boss).send(rates).expect(200);
    expect(told).toHaveLength(1);
    await request(api).put("/admin/api/pricing").set(boss).send({ ...rates, dailyUsd: 3000 }).expect(400);
    expect((await request(api).get("/admin/api/pricing").set(boss)).body).toMatchObject({ dailyUsd: 900, monthlyUsd: 2000, maxPayoutGmd: 10000, blockOnDispute: false });
    const { body } = await request(api).get("/pricing").expect(200);
    expect([body.rate, body.profitPct]).toEqual([73, 0.01]);
    expect(body.blockOnDispute).toBeUndefined(); // our own rules are not public
  });

  test("the graphs count only money that was sent, on the admin's own days", async () => {
    await paidTransfer();
    await pool.query("update transfers set status = 'REFUNDED' where id = $1", [await paidTransfer()]);
    const { body } = await request(api).get("/admin/api/overview?offset=300").set(boss).expect(200);
    expect(body.days).toHaveLength(30);
    expect(body.days[29]).toMatchObject({ day: new Date(Date.now() - 300 * 60000).toISOString().slice(0, 10), transfers: 1, cents: 5000 });
    expect(body.wallets).toEqual([{ channel: "wave", cents: 5000 }]);
    expect(body.latest).toHaveLength(2);
    await request(api).get("/admin/api/overview?offset=nonsense").set(boss).expect(200);
    await request(api).get("/admin/api/overview").set(as("u1")).expect(403);
  });

  test("the next page starts after the last row, also when two rows share a time", async () => {
    await pool.query("insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, created_at) select gen_random_uuid(), 'u1', 'DELIVERED', 5000, 200, 5200, 3600, 72, 'wave', now() - (n / 40) * interval '1 day' from generate_series(1, 60) n");
    const page = async (after = "") => (await request(api).get(`/admin/api/transfers?after=${after}`).set(boss)).body.map((t: { id: string }) => t.id);
    const first = await page(), second = await page(first.at(-1));
    expect([first.length, second.length, new Set([...first, ...second]).size]).toEqual([50, 10, 60]);
    expect((await page("nonsense")).length).toBe(50);

    await pool.query("insert into admin_audit (admin_email, action) select 'boss@example.com', 'rates' from generate_series(1, 55)");
    const log = async (after = "") => (await request(api).get(`/admin/api/audit?after=${after}`).set(boss)).body.map((r: { id: string }) => r.id);
    const newest = await log();
    expect([newest.length, (await log(newest.at(-1))).length]).toEqual([50, 5]);
    const people = async (after: string) => (await request(api).get(`/admin/api/customers?after=${after}`).set(boss)).body.map((c: { id: string }) => c.id);
    expect(await people("u1")).toContain("boss");
    expect(await people("u1")).not.toContain("u1");
    await sendIds("u1");
    expect((await request(api).get("/admin/api/kyc?after=u1").set(boss)).body).toEqual([]);
  });

  test("the database refuses a wrong status or amount", async () => {
    const id = await paidTransfer();
    await expect(pool.query("update transfers set status = 'DELIVERD' where id = $1", [id])).rejects.toThrow("transfers_status");
    await expect(pool.query("update transfers set send_cents = -1 where id = $1", [id])).rejects.toThrow("transfers_amounts");
  });

  test("one customer's page has their months, limits and history, and says why they were stopped", async () => {
    await paidTransfer();
    await setLimits("u1", { maxUsd: 200 }).expect(200);
    await request(api).post("/admin/api/customers/u1/block").set(boss).send({ reason: "Card owner called us" }).expect(200);
    const { body } = await request(api).get("/admin/api/customers/u1?offset=0").set(boss).expect(200);
    expect(body).toMatchObject({ name: "Awa Jallow", transfers: 1, cents: 5000, blocked: true, blocked_reason: "Card owner called us", limits: { maxCents: 20000, dayCents: 5000, monthCents: 5000 } });
    expect(body.months).toHaveLength(12);
    expect(body.months[11].cents).toBe(5000);
    expect(body.recipients).toMatchObject([{ channel: "wave", number: "+220877001234", cents: 5000 }]);
    expect(body.history.changes.map((c: { action: string }) => c.action)).toEqual(["block", "limits"]);
    await request(api).get("/admin/api/customers/nobody").set(boss).expect(404);
    await request(api).get("/admin/api/customers/u1").set(as("u1")).expect(403);
    const only = async (which: string) => (await request(api).get(`/admin/api/customers?only=${which}`).set(boss)).body.map((c: { id: string }) => c.id);
    expect([await only("stopped"), await only("limits"), await only("ids"), await only("toString")]).toEqual([["u1"], ["u1"], [], ["u1", "boss"]]);
  });

  test("customers show their own totals, without unpaid or refunded money", async () => {
    await paidTransfer();
    await paidTransfer();
    await pool.query("update transfers set status = 'REFUNDED' where id = $1", [await paidTransfer()]);
    await pool.query("update transfers set status = 'CREATED' where id = $1", [await paidTransfer()]);
    const { body } = await request(api).get("/admin/api/customers").set(boss).expect(200);
    expect(body.map((c: any) => [c.email, c.name, Number(c.transfers), Number(c.paid_cents)])).toEqual([["awa@example.com", "Awa Jallow", 3, 10400], ["boss@example.com", null, 0, 0]]);
  });

  const setLimits = (user: string, body: object) => request(api).put(`/admin/api/customers/${user}/limits`).set(boss).send(body);
  test("an admin gives one customer their own limits, and takes them away again", async () => {
    await setLimits("u1", { maxUsd: "200", dailyUsd: "", monthlyUsd: 500 }).expect(200);
    const awa = async () => (await request(api).get("/admin/api/customers?q=awa").set(boss)).body[0];
    expect([Number((await awa()).max_usd), (await awa()).daily_usd, Number((await awa()).monthly_usd)]).toEqual([200, null, 500]);
    expect((await request(api).get("/transfers/limits").set(as("u1"))).body.maxUsd).toBe(200);
    expect((await request(api).get("/admin/api/audit").set(boss)).body[0]).toMatchObject({ action: "limits", target: "u1", name: "Awa Jallow" });
    await setLimits("u1", { maxUsd: 1 }).expect(400);
    await setLimits("u1", { dailyUsd: 300, monthlyUsd: 200 }).expect(400);
    await setLimits("nobody", { maxUsd: 200 }).expect(404);
    await setLimits("u1", {}).expect(200);
    expect((await awa()).max_usd).toBeNull();
    await request(api).put("/admin/api/customers/u1/limits").set(as("u1")).send({ maxUsd: 9000 }).expect(403);
  });

  const notice = () => request(api).post("/webhooks/stripe").set("Stripe-Signature", "good").set("content-type", "application/json").send(JSON.stringify({ type: "charge.dispute.created", disputeId: "dp_1" }));
  const disputed = async () => { const id = await paidTransfer(); await pool.query("update transfers set stripe_payment_intent_id = 'pi_bad' where id = $1", [id]); return id; };
  const isBlocked = async () => (await pool.query("select 1 from blocked_users where user_id = 'u1'")).rowCount === 1;

  test("a dispute tells the admins once, blocks the customer and holds the money", async () => {
    const id = await disputed();
    await notice().expect(200);
    await notice().expect(200);
    await disputes.sync();
    expect(told).toHaveLength(1);
    expect(told[0]).toMatch(/DISPUTE.*\$52\.00[\s\S]*no longer send[\s\S]*2027-01-08/);
    expect(await isBlocked()).toBe(true);
    expect((await request(api).get("/admin/api/summary").set(boss)).body.disputes).toBe(1);
    expect((await request(api).get("/admin/api/payments/disputes").set(boss)).body[0]).toMatchObject({ id: "dp_1", transfer_id: id, sender: "Awa Jallow", blocked: true });
    expect((await request(api).post(`/admin/api/transfers/${id}/send`).set(boss)).body.error).toMatch(/disputed/);
    await request(api).post(`/admin/api/transfers/${id}/refund`).set(boss).send({ reason: "asked" }).expect(400);
    await pool.query("update transfers set updated_at = now() - interval '5 minutes'");
    await payoutService(pool, payments, payout, quiet).retryStuck();
    expect(payout.send).not.toHaveBeenCalled();
    await request(api).post("/admin/api/customers/u1/unblock").set(boss).expect(200);
    bank = { status: "won" };
    await notice().expect(200);
    expect(await isBlocked()).toBe(false);
    expect(told.slice(1)).toEqual([expect.stringMatching(/may send again/), expect.stringMatching(/won/)]);
    await request(api).post(`/admin/api/transfers/${id}/send`).set(boss).expect(200);
    expect(payout.send).toHaveBeenCalledTimes(1);
  });

  test("a lost dispute closes a transfer that never went out", async () => {
    const id = await disputed();
    await notice().expect(200);
    bank = { status: "lost" };
    await notice().expect(200);
    expect((await statusOf(id)).status).toBe("REFUNDED");
    expect(payout.send).not.toHaveBeenCalled();
  });

  test("transfers are found by receipt, phone, recipient and customer", async () => {
    const id = await paidTransfer();
    await pool.query("update transfers set recipient_name = 'Fatou Camara' where id = $1", [id]);
    await paidTransfer();
    const found = async (q: string) => (await request(api).get("/admin/api/transfers").query({ q }).set(boss).expect(200)).body.map((t: { id: string }) => t.id);
    const receipt = `2R-${id.slice(0, 8).toUpperCase()}`;
    expect([await found(receipt), await found(receipt.slice(0, 9)), await found(id), await found("camara")]).toEqual([[id], [id], [id], [id]]);
    expect([(await found("877001234")).length, (await found("awa jal")).length, (await found("awa@example")).length, (await found("")).length]).toEqual([2, 2, 2, 2]);
    expect([await found("nobody"), await found("2R-"), await found("%")]).toEqual([[], [], []]);
    await request(api).get("/admin/api/transfers?q=%00").set(boss).expect(400);
  });

  test("someone who does not exist cannot be stopped", async () => {
    await request(api).post("/admin/api/customers/nobody/block").set(boss).expect(404);
    expect((await pool.query("select 1 from blocked_users")).rowCount).toBe(0);
  });

  test("blocking on a dispute can be switched off", async () => {
    await disputed();
    await pool.query("update pricing_settings set block_on_dispute = false");
    await notice().expect(200);
    expect([told.length, await isBlocked()]).toEqual([1, false]);
  });

  test("the payments page is for admins only and names the customer behind each payment", async () => {
    await disputed();
    for (const path of ["", "/balance", "/disputes"]) await request(api).get(`/admin/api/payments${path}`).set(as("u1")).expect(403);
    const { body } = await request(api).get("/admin/api/payments?filter=failed&after=ch_0").set(boss).expect(200);
    expect(payments.list).toHaveBeenLastCalledWith("failed", "ch_0");
    expect(body.payments.map((p: any) => p.transfer?.sender ?? null)).toEqual(["Awa Jallow", null]);
    await request(api).get("/admin/api/payments?filter=constructor").set(boss).expect(200);
    expect(payments.list).toHaveBeenLastCalledWith("", undefined);
    vi.mocked(payments.balance).mockRejectedValueOnce(new Error("Invalid API Key provided: abc"));
    expect((await request(api).get("/admin/api/payments/balance").set(boss)).body.error).toMatch(/could not be asked/);
  });
});
