import request from "supertest";
import Stripe from "stripe";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { stripePayments } from "../../src/clients/stripe.ts";
import { customers, url } from "../helpers/customers.ts";

const SECRET = "whsec_only_stripe_and_we_know_this";

// Stripe's own library signs and checks here. Only the calls to Stripe are pretend.
describe.skipIf(!url)("notices that claim to come from Stripe", () => {
  const { pool, payments, now, create, startPaying, statusOf } = customers("forged_notices_test");
  payments.verifyWebhook = stripePayments("sk_test_x", SECRET).verifyWebhook;
  const stripe = new Stripe("sk_test_x");
  let id: string, body: string;

  const notice = (paymentIntent: string, type = "payment_intent.succeeded", extra = {}) =>
    JSON.stringify({ id: `evt_${Math.random()}`, object: "event", type, data: { object: { id: paymentIntent, object: "payment_intent", ...extra } } });
  const sign = (payload: string, secret = SECRET, ago = 0) =>
    stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp: Math.floor(Date.now() / 1000) - ago });
  const deliver = (payload: string, signature?: string) => {
    const call = request(now.api).post("/webhooks/stripe").set("content-type", "application/json");
    return (signature === undefined ? call : call.set("Stripe-Signature", signature)).send(payload);
  };
  const settled = () => new Promise((done) => setTimeout(done, 100));

  beforeEach(async () => {
    id = (await create().expect(201)).body.id;
    await startPaying(id).expect(200);
    body = notice((await pool.query("select stripe_payment_intent_id as pi from transfers where id = $1", [id])).rows[0].pi);
  });

  test("without the right signature they get 400 and change nothing", async () => {
    await deliver(body).expect(400);
    await deliver(body, "").expect(400);
    await deliver(body, "t=1,v1=00").expect(400);
    await deliver(body, sign(body, "whsec_a_guess")).expect(400);
    await deliver(body.replace("succeeded", "succeeded "), sign(body)).expect(400); // one byte changed
    await deliver(body, sign(body, SECRET, 301)).expect(400); // a real notice, copied and sent again later
    await settled();
    expect(await statusOf(id)).toBe("CREATED");
    expect(now.payout.send).not.toHaveBeenCalled();
  });

  test("the same real notice ten times at once pays the family once", async () => {
    const signature = sign(body);
    const answers = await Promise.all(Array.from({ length: 10 }, () => deliver(body, signature)));
    expect(new Set(answers.map((r) => r.status))).toEqual(new Set([200]));
    await Promise.all([now.service.retryStuck(), now.service.retryStuck()]);
    await settled();
    expect(now.payout.send).toHaveBeenCalledTimes(1);
  });

  test("a real signature is not enough: Stripe must say the money matches", async () => {
    const real = payments.check;
    const lie = async (change: object) => {
      payments.check = async (pi) => ({ ...(await real(pi)), ...change });
      await deliver(body, sign(body)).expect(200);
      await settled();
      expect([change, await statusOf(id)]).toEqual([change, "CREATED"]);
    };
    await lie({ amountCents: 1 });
    await lie({ currency: "gmd" });
    await lie({ status: "requires_action" });
    await lie({ transferId: "11111111-1111-4111-8111-111111111111" });
    payments.check = real;
    expect(now.payout.send).not.toHaveBeenCalled();
  });

  test("notices in the wrong order do not undo each other", async () => {
    await deliver(body, sign(body)).expect(200);
    await settled();
    const late = notice(JSON.parse(body).data.object.id, "payment_intent.payment_failed");
    await deliver(late, sign(late)).expect(200);
    for (const type of ["charge.refunded", "payout.failed", "invoice.paid"]) { const other = notice("x_1", type); await deliver(other, sign(other)).expect(200); }
    expect(await statusOf(id)).toBe("PAYOUT_PENDING");
  });

  test("when Stripe cannot be asked we answer 500, so Stripe sends the notice again", async () => {
    vi.spyOn(payments, "check").mockRejectedValueOnce(new Error("Stripe is down"));
    await deliver(body, sign(body)).expect(500);
    await deliver(body, sign(body)).expect(200);
    await settled();
    expect(now.payout.send).toHaveBeenCalledTimes(1);
  });
});
