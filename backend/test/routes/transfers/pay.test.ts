import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { PayoutError } from "../../../src/clients/waychit.ts";
import { reserve } from "../../../src/repositories/reservePayment.ts";
import { findTransfer } from "../../../src/repositories/transfers.ts";
import { customers, url } from "../../helpers/customers.ts";

describe.skipIf(!url)("paying for a transfer", () => {
  const { pool, payments, refunds, mails, now, create, pay, statusOf } = customers("transfers_pay_test");

  test("the sender is emailed once for the payment and once when it arrives", async () => {
    now.payout.send = vi.fn(async () => ({ id: "po_1", status: "succeeded" }));
    const { body } = await create().expect(201);
    await pay(body.id);
    await pay(body.id); // Stripe repeating itself must not write again
    expect(mails).toEqual(["u1: D 3,600 is on its way", "u1: D " + body.receiveGmd.toLocaleString("en-US") + " delivered"]);
  });

  test("history shows the sender's own paid transfers only", async () => {
    const { id } = (await create()).body;
    await create();
    await pay(id);
    const list = async (user: string) => (await request(now.api).get("/transfers").set("x-user", user)).body;
    expect(await list("u1")).toMatchObject([{ id, channel: "wave", phoneNumber: "+220877001234", recipientName: "Binta" }]);
    expect(await list("u2")).toEqual([]);
  });

  test("an unpaid transfer is closed after 30 minutes and cannot be paid", async () => {
    const { body } = await create();
    await request(now.api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    await now.service.retryStuck();
    expect(await statusOf(body.id)).toBe("CREATED"); // too early
    await pool.query("update transfers set created_at = now() - interval '31 minutes', updated_at = now() - interval '31 minutes'");
    await now.service.retryStuck();
    expect(await statusOf(body.id)).toBe("EXPIRED");
    const late = await request(now.api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    expect(late.body.error).toMatch(/expired/);
  });

  test("a payment whose webhook never came is still sent, once", async () => {
    const { body } = await create();
    await request(now.api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    await pool.query("update transfers set created_at = now() - interval '31 minutes', updated_at = now() - interval '31 minutes'");
    vi.mocked(payments.closeUnpaid).mockResolvedValueOnce("succeeded");
    await now.service.retryStuck();
    await now.service.retryStuck();
    expect(now.payout.send).toHaveBeenCalledTimes(1);
    expect(await statusOf(body.id)).toBe("PAYOUT_PENDING");
  });

  test("another user cannot see or pay someone's transfer", async () => {
    const { body } = await create("u1");
    expect((await request(now.api).get(`/transfers/${body.id}`).set("x-user", "u2")).status).toBe(404);
    expect((await request(now.api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u2").send({ paymentMethodId: "pm" })).status).toBe(404);
  });

  test("an old price cannot be paid later", async () => {
    const { body } = await create();
    await pool.query("update transfers set created_at = now() - interval '31 minutes'");
    const res = await request(now.api).post(`/transfers/${body.id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/expired/);
  });

  test("a bad Stripe signature changes nothing", async () => {
    expect((await request(now.api).post("/webhooks/stripe").set("Stripe-Signature", "bad").send("{}")).status).toBe(400);
  });

  test("a paid transfer is sent once, even if the webhook repeats", async () => {
    const { body } = await create();
    await pay(body.id);
    await pay(body.id);
    expect(now.payout.send).toHaveBeenCalledTimes(1);
    expect(await statusOf(body.id)).toBe("PAYOUT_PENDING");
  });

  test("Waychit webhook reads the status back before delivering", async () => {
    const { body } = await create();
    await pay(body.id);
    const res = await request(now.api).post("/webhooks/waychit").send({ data: { id: "po_1" } });
    expect(res.status).toBe(200);
    expect(await statusOf(body.id)).toBe("DELIVERED");
  });

  test("an empty payout balance leaves the transfer PAID for the retry job", async () => {
    now.payout.send = vi.fn(async () => { throw new PayoutError(400, "Insufficient balance"); });
    const { body } = await create();
    await pay(body.id);
    expect(await statusOf(body.id)).toBe("PAID");
    expect(refunds).toEqual([]);
  });

  test("a rejected destination refunds the card", async () => {
    now.payout.send = vi.fn(async () => { throw new PayoutError(400, "Invalid phone number"); });
    const { body } = await create();
    await pay(body.id);
    expect(await statusOf(body.id)).toBe("REFUNDED");
    expect(refunds).toEqual([body.id]);
  });

  test("retry job pays a stuck transfer once the balance is topped up", async () => {
    now.payout.send = vi.fn(async () => { throw new PayoutError(400, "Insufficient balance"); });
    const { body } = await create();
    await pay(body.id);
    await pool.query("update transfers set updated_at = now() - interval '5 minutes'");
    now.payout.send = vi.fn(async () => ({ id: "po_2", status: "succeeded" }));
    await now.service.retryStuck();
    expect(await statusOf(body.id)).toBe("DELIVERED");
  });

  test("a card is never charged for a transfer that was closed a moment before", async () => {
    const { body } = await create();
    const t = (await findTransfer(pool, body.id))!;
    await pool.query("delete from transfers where id = $1", [body.id]); // the account was closed
    await expect(reserve(pool, t, async () => "canceled")).rejects.toThrow(/closed/);
    const other = (await findTransfer(pool, (await create()).body.id))!;
    await pool.query("update transfers set status = 'EXPIRED' where id = $1", [other.id]);
    await expect(reserve(pool, other, async () => "canceled")).rejects.toThrow(/closed/);
  });
});
