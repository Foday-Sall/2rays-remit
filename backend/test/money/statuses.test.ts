import { describe, expect, test } from "vitest";
import { findTransfer, markPaid, setStatus } from "../../src/repositories/transfers.ts";
import { payouts, url } from "../helpers/payouts.ts";

const ALL = ["CREATED", "PAID", "PAYOUT_PENDING", "PAYOUT_FAILED", "DELIVERED", "REFUNDED", "EXPIRED"];
const ALLOWED = new Set([
  "CREATED>PAID", "CREATED>EXPIRED",
  "PAID>PAYOUT_PENDING", "PAID>DELIVERED", "PAID>PAYOUT_FAILED",
  "PAYOUT_PENDING>PAYOUT_PENDING", "PAYOUT_PENDING>DELIVERED", "PAYOUT_PENDING>PAYOUT_FAILED",
  "DELIVERED>PAYOUT_FAILED", "PAYOUT_FAILED>PAYOUT_FAILED", "PAYOUT_FAILED>REFUNDED",
]);

describe.skipIf(!url)("the steps of a transfer", () => {
  const { pool, add, statusOf } = payouts("money_statuses_test");

  test("every step that is not on the list is refused", async () => {
    for (const from of ALL) for (const to of ALL.filter((s) => s !== "CREATED")) {
      const t = await add(from, `po-${from}-${to}`);
      const moved = to === "PAID" ? !!(await markPaid(pool, t.stripePaymentIntentId!, true)) : await setStatus(pool, t.id, to, t.payoutId!);
      expect([from, to, moved]).toEqual([from, to, ALLOWED.has(`${from}>${to}`)]);
      expect(await statusOf(t.id)).toBe(moved ? to : from);
    }
  });

  test("a delivered transfer fails only when that same payout came back", async () => {
    const t = await add("DELIVERED", "manual:RCPT-7");
    expect(await setStatus(pool, t.id, "PAYOUT_FAILED", "po_other")).toBe(false);
  });

  test("the database itself refuses a changed amount, person or destination", async () => {
    const t = await add("PAID");
    for (const change of ["receive_gmd = 999999", "send_cents = 1, total_cents = 316", "user_id = 'thief'", "phone_number = '+220879999999'", "channel = 'qmoney'", "stripe_payment_intent_id = 'pi_other'"]) {
      await expect(pool.query(`update transfers set ${change} where id = $1`, [t.id]), change).rejects.toThrow("cannot be changed");
    }
    await expect(pool.query("update transfers set fee_cents = 1 where id = $1", [t.id])).rejects.toThrow("transfers_total");
    expect(await findTransfer(pool, t.id)).toMatchObject({ receiveGmd: 3600, userId: "u1", phoneNumber: "+220877001234" });
  });
});
