import { describe, expect, test } from "vitest";
import { notFound, payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("when Waychit refuses a payout", () => {
  const { refund, service, now, add, statusOf } = payouts("payout_refused_test");

  test.each([401, 403])("a %i from Waychit (our key is wrong) does not refund the customer", async (status) => {
    now.answer = () => [status, { message: "API key" }];
    const t = await add("PAID");
    await service.send(t);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("PAID");
  });

  test.each([[409, "Idempotency key reused"], [400, "Duplicate clientReference"]])("%i %s: the payout already went out, so no refund on top", async (status, message) => {
    now.answer = (method) => (method === "POST" ? [status, { message }] : [200, { data: { id: "po_1", status: "succeeded" } }]);
    const t = await add("PAID");
    await service.send(t);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("a refused destination with no payout on record is refunded", async () => {
    now.answer = (method) => (method === "POST" ? [400, { message: "Invalid phone number" }] : notFound);
    const t = await add("PAID");
    await service.send(t);
    expect(refund).toHaveBeenCalledTimes(1);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("a payout reversed after delivery refunds the customer", async () => {
    now.answer = () => [200, { data: { id: "po_1", status: "reversed" } }];
    const t = await add("DELIVERED", "po_1");
    await service.checkPayout("po_1");
    expect(refund).toHaveBeenCalledTimes(1);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("an answer that cannot be read never leads to a refund", async () => {
    for (const body of [{}, { data: {} }, { data: { payouts: [] } }, { data: { id: "po_1", status: "succeeded", clientReference: "someone-else" } }]) {
      now.answer = (method) => (method === "POST" ? [409, { message: "Idempotency key reused" }] : [200, body]);
      const t = await add("PAID");
      await service.send(t);
      expect(await statusOf(t.id)).toBe("PAID");
    }
    expect(refund).not.toHaveBeenCalled();
  });
});
