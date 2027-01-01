import request from "supertest";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PayoutError } from "../../../src/clients/waychit.ts";
import { approve } from "../../../src/repositories/misuse.ts";
import { findTransfer } from "../../../src/repositories/transfers.ts";
import { customers, url, wallet } from "../../helpers/customers.ts";

describe.skipIf(!url)("ways to make us lose money", () => {
  const { pool, payments, refunds, now, create, pay, statusOf, startPaying } = customers("misuse_test");
  const notice = (type: string, paymentIntentId: string) => request(now.api).post("/webhooks/stripe").set("Stripe-Signature", "good").set("content-type", "application/json").send(JSON.stringify({ type, paymentIntentId }));
  const later = () => pool.query("update transfers set updated_at = now() - interval '5 minutes', held_until = null");
  const risky = () => { const real = payments.check; vi.spyOn(payments, "check").mockImplementation(async (pi) => ({ ...(await real(pi)), risky: true })); };

  beforeEach(async () => {
    vi.restoreAllMocks();
    await pool.query("delete from blocked_users; update pricing_settings set refunds_per_day = 3, card_tries_per_day = 10, hold_risky = true");
  });

  test("a wrong number cannot be refunded again and again", async () => {
    now.payout.send = vi.fn(async () => { throw new PayoutError(400, "Invalid phone number"); });
    const open = (await create()).body.id; // started before the limit was reached
    await pool.query("update pricing_settings set refunds_per_day = 2");
    for (let i = 0; i < 2; i++) await pay((await create()).body.id);
    expect(refunds).toHaveLength(2);
    expect((await create()).body.error).toMatch(/sent back today/);
    expect((await startPaying(open)).status).toBe(400);
    expect((await create("u2")).status).toBe(201);
    await pool.query("update transfers set created_at = now() - interval '25 hours' where status = 'REFUNDED'");
    expect((await create()).status).toBe(201);
  });

  test("paid money of a stopped customer waits, until an admin sends it", async () => {
    const { id } = (await create()).body;
    await startPaying(id);
    await pool.query("insert into blocked_users (user_id, blocked_by) values ('u1', 'boss')");
    const pi = (await findTransfer(pool, id))!.stripePaymentIntentId!;
    await notice("payment_intent.succeeded", pi);
    await later();
    await now.service.retryStuck();
    expect(await statusOf(id)).toBe("PAID");
    expect(now.payout.send).not.toHaveBeenCalled();
    await approve(pool, id);
    await later();
    await now.service.retryStuck();
    expect(now.payout.send).toHaveBeenCalledTimes(1);
  });

  test("a risky card waits for an admin, unless that is switched off", async () => {
    risky();
    const { id } = (await create()).body;
    await pay(id);
    expect([await statusOf(id), vi.mocked(now.payout.send).mock.calls.length]).toEqual(["PAID", 0]);
    await pool.query("update pricing_settings set hold_risky = false");
    await later();
    await now.service.retryStuck();
    expect(now.payout.send).toHaveBeenCalledTimes(1);
  });

  test("a thief cannot try card after card", async () => {
    await pool.query("update pricing_settings set card_tries_per_day = 3");
    const { id } = (await create()).body;
    expect([(await startPaying(id)).status, (await startPaying(id)).status, (await startPaying(id)).status, (await startPaying(id)).status]).toEqual([200, 200, 200, 400]);
    expect((await create()).body.error).toMatch(/Too many cards/);
    expect((await create("u2")).status).toBe(201);
  });

  test("cards tried straight at Stripe are counted from its notices, and the payment is closed", async () => {
    await pool.query("update pricing_settings set card_tries_per_day = 3");
    const { id } = (await create()).body;
    await startPaying(id);
    const pi = (await findTransfer(pool, id))!.stripePaymentIntentId!;
    for (let i = 0; i < 2; i++) await notice("payment_intent.payment_failed", pi).expect(200);
    expect(await statusOf(id)).toBe("CREATED");
    await notice("payment_intent.payment_failed", pi).expect(200);
    expect(await statusOf(id)).toBe("EXPIRED");
  });

  test("cards that were paid with do not count", async () => {
    await pool.query("update pricing_settings set card_tries_per_day = 2");
    for (let i = 0; i < 3; i++) { now.payout.send = vi.fn(async () => ({ id: `po_${i}`, status: "succeeded" })); await pay((await create("u1", { ...wallet, sendUsd: 20 })).body.id); }
    expect((await create()).status).toBe(201);
  });

  test("a transfer closed while Stripe was opening the payment is never charged", async () => {
    const { id } = (await create()).body;
    vi.spyOn(payments, "createPaymentIntent").mockImplementation(async () => { await pool.query("delete from transfers where id = $1", [id]); return { id: "pi_late", clientSecret: "s" }; });
    const r = await startPaying(id);
    expect([r.status, r.body.clientSecret]).toEqual([400, undefined]);
    expect(payments.closeUnpaid).toHaveBeenCalledWith("pi_late");
  });
});
