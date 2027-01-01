import { beforeEach, expect, test, vi } from "vitest";
import type { Transfer } from "../../src/repositories/transfers.ts";

const intents = { create: vi.fn(), update: vi.fn(), cancel: vi.fn(), retrieve: vi.fn() };
const refunds = { create: vi.fn(), list: vi.fn() }, disputes = { list: vi.fn() };
vi.mock("stripe", () => ({ default: class { paymentIntents = intents; refunds = refunds; disputes = disputes; } }));
const { stripePayments } = await import("../../src/clients/stripe.ts");

const payments = stripePayments("sk", "wh");
const transfer = (pi: string | null) => ({ id: "t1", totalCents: 5315, stripePaymentIntentId: pi }) as Transfer;
beforeEach(() => vi.resetAllMocks());

test("a second card changes the same payment instead of making another", async () => {
  intents.update.mockResolvedValue({ id: "pi_1", client_secret: "s" });
  expect((await payments.createPaymentIntent(transfer("pi_1"), "pm_2")).id).toBe("pi_1");
  expect(intents.create).not.toHaveBeenCalled();
});

test("customers see card messages, never our setup errors", async () => {
  intents.create.mockRejectedValueOnce({ type: "StripeCardError", message: "Your card was declined." });
  await expect(payments.createPaymentIntent(transfer(null), "pm")).rejects.toThrow("Your card was declined.");
  intents.create.mockRejectedValueOnce({ type: "StripeAuthenticationError", message: "Invalid API Key provided: abc" });
  await expect(payments.createPaymentIntent(transfer(null), "pm")).rejects.toThrow("Payment could not be started");
});

test("closing a payment that was already paid says so", async () => {
  intents.cancel.mockRejectedValue({ code: "payment_intent_unexpected_state" });
  intents.retrieve.mockResolvedValue({ status: "succeeded" });
  expect(await payments.closeUnpaid("pi_1")).toBe("succeeded");
});

test("a live key does not try to refund an old test payment", async () => {
  refunds.create.mockResolvedValue({});
  const live = stripePayments("sk_live_x", "wh");
  await live.refund({ ...transfer("pi_1"), live: false });
  expect(refunds.create).not.toHaveBeenCalled();
  await live.refund({ ...transfer("pi_1"), live: true });
  await stripePayments("sk_test_x", "wh").refund({ ...transfer("pi_1"), live: false });
  expect(refunds.create).toHaveBeenCalledTimes(2);
});

test("the check before sending reads refunds and the dispute's real result", async () => {
  const charge = (more: object) => intents.retrieve.mockResolvedValue({ id: "pi_1", status: "succeeded", amount_received: 5315, currency: "usd", metadata: { transferId: "t1" }, livemode: true, latest_charge: { amount_refunded: 0, disputed: false, ...more } });
  charge({ amount_refunded: 200 });
  expect(await payments.check("pi_1")).toMatchObject({ refundedCents: 200, disputed: false });
  expect(disputes.list).not.toHaveBeenCalled();
  charge({ disputed: true });
  disputes.list.mockResolvedValue({ data: [{ status: "needs_response" }] });
  expect((await payments.check("pi_1")).disputed).toBe(true);
  disputes.list.mockResolvedValue({ data: [{ status: "won" }] });
  expect((await payments.check("pi_1")).disputed).toBe(false);
});

test("refunds that worked and refunds the bank sent back are told apart", async () => {
  refunds.list.mockReturnValue([{ status: "succeeded", payment_intent: "pi_1" }, { status: "failed", payment_intent: "pi_2" }, { status: "failed", payment_intent: null }]);
  expect(await payments.recentRefunds()).toEqual({ failed: ["pi_2"], done: ["pi_1"] });
});

test("paying again for a payment that already went through is refused clearly", async () => {
  intents.update.mockRejectedValue({ code: "payment_intent_unexpected_state" });
  await expect(payments.createPaymentIntent(transfer("pi_1"), "pm_2")).rejects.toThrow(/already going through/);
  expect(intents.create).not.toHaveBeenCalled();
});
