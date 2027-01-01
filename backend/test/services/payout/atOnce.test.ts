import { describe, expect, test } from "vitest";
import { notFound, payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("things that happen at the same moment", () => {
  const { pool, refund, service, now, add, statusOf } = payouts("payout_at_once_test");

  test("a late refusal never refunds a transfer an admin already sent by hand", async () => {
    const t = await add("PAID");
    now.answer = (method) => (method === "POST" ? [400, "Invalid phone"] : notFound);
    const slow = globalThis.fetch;
    globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
      await pool.query("update transfers set status = 'DELIVERED', payout_id = 'manual:RCPT-1' where id = $1", [t.id]);
      return slow(...args);
    }) as typeof fetch;
    await service.send(t);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("a delivered payout that Waychit sends back is still refunded, once", async () => {
    const t = await add("DELIVERED", "po_back");
    now.answer = () => [200, { data: { id: "po_back", status: "reversed" } }];
    await service.checkPayout("po_back");
    await service.checkPayout("po_back");
    expect(refund).toHaveBeenCalledTimes(1);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });
});
