import type { Pool } from "pg";
import type { Payments } from "../../clients/stripe.ts";
import { markRefundedAfter, markRefundFailed } from "../../repositories/transfers.ts";
import { describe } from "../telegram/send.ts";

// A closed card can send a refund back days later. The money is then with us again, and only a person can settle it.
export const refundService = (pool: Pool, payments: Payments, tell: (text: string) => void = () => {}) => ({
  async sync() {
    const { failed, done } = await payments.recentRefunds();
    for (const t of await markRefundedAfter(pool, done)) {
      tell(`CHECK THIS: a payment was refunded in Stripe, but the family was already paid. That money is lost.\n${describe(t)}`);
    }
    for (const t of await markRefundFailed(pool, failed)) {
      tell(`REFUND SENT BACK: the customer's bank did not take it. Pay them back another way.\n${describe(t)}`);
    }
  },
});
