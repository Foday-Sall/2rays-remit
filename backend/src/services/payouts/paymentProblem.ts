import type { PaymentCheck } from "../../clients/stripe.ts";
import type { Transfer } from "../../repositories/transfers.ts";

export const matches = (p: PaymentCheck, t: Transfer) => p.status === "succeeded" && p.amountCents === t.totalCents && p.currency === "usd" && p.transferId === t.id;

// Why the money must not be sent on, from what Stripe says now. Null means it is paid and still ours.
export function paymentProblem(p: PaymentCheck, t: Transfer): { reason: string; refunded: boolean } | null {
  if (!matches(p, t)) return { reason: "Stripe does not show this payment as paid in full.", refunded: false };
  if (p.disputed) return { reason: "The customer disputed this payment with their bank.", refunded: false };
  if (p.refundedCents > 0) return { reason: "This payment was refunded in Stripe.", refunded: true };
  return null;
}
