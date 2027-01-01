import { describe, expect, test } from "vitest";
import { refundService } from "../../../src/services/payments/refunds.ts";
import { payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("a refund the bank sends back", () => {
  const { pool, add, said, statusOf, refund } = payouts("refund_failed_test");

  test("tells the admins once and never refunds again by itself", async () => {
    const [back, fine] = [await add("REFUNDED"), await add("REFUNDED")];
    const service = refundService(pool, { recentRefunds: async () => ({ failed: [back.id], done: [] }) } as any, (text) => said.push(text));
    await service.sync();
    await service.sync();
    expect(said).toEqual([expect.stringMatching(/REFUND SENT BACK[\s\S]*\$53\.15/)]);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(back.id)).toBe("REFUNDED");
    const { rows } = await pool.query("select id from transfers where refund_failed_at is not null");
    expect(rows.map((r) => r.id)).toEqual([back.id]);
    expect(fine.id).not.toBe(back.id);
  });

  test("a payment refunded in Stripe after the family was paid is reported once", async () => {
    const [sent, ours] = [await add("DELIVERED", "po_1"), await add("REFUNDED")];
    const service = refundService(pool, { recentRefunds: async () => ({ failed: [], done: [sent.id, ours.id] }) } as any, (text) => said.push(text));
    await service.sync();
    await service.sync();
    expect(said).toEqual([expect.stringMatching(/already paid[\s\S]*\$53\.15/)]);
    expect(await statusOf(sent.id)).toBe("DELIVERED");
  });
});
