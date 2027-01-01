import type { Pool } from "pg";
import type { Payments } from "../../clients/stripe.ts";
import { countCardFail } from "../../repositories/misuse.ts";
import { setStatus } from "../../repositories/transfers.ts";

// Thieves test stolen cards on one open payment without asking our server, so Stripe's own notices are counted too.
export async function cardFailed(pool: Pool, payments: Payments, paymentIntentId: string, tell: (text: string) => void = () => {}) {
  const t = await countCardFail(pool, paymentIntentId);
  if (!t || (await payments.closeUnpaid(paymentIntentId)) !== "canceled") return;
  if (await setStatus(pool, t.id, "EXPIRED")) tell("CHECK THIS: one customer tried too many cards today. Their payment was closed and nothing was sent.");
}
