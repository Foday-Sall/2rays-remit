import type { Pool } from "pg";
import type { Payments } from "../../clients/stripe.ts";
import { needsApproval } from "../../repositories/misuse.ts";
import type { Transfer } from "../../repositories/transfers.ts";
import type { logger } from "../system/logger.ts";
import { paymentProblem } from "./paymentProblem.ts";

type Problem = { reason: string; refunded: boolean };
const wait = (reason: string): Problem => ({ reason, refunded: false });

// Asked every time, right before the money leaves: a payment can be refunded or disputed while the transfer waits.
export async function whyWait(pool: Pool, payments: Payments, log: Pick<typeof logger, "warn">, t: Transfer): Promise<Problem | null> {
  const { stopped, holdRisky } = await needsApproval(pool, t.id);
  if (stopped) return wait("You stopped this customer, or took back their ID. Send it or refund it.");
  try {
    const p = await payments.check(t.stripePaymentIntentId!);
    return paymentProblem(p, t) ?? (p.risky && holdRisky ? wait("Stripe says this card may be stolen. Check the customer, then send it or refund it.") : null);
  } catch (e) {
    log.warn({ err: e }, `Stripe could not be asked about ${t.id}, waiting`);
    return wait("Stripe could not be asked if this is still paid. Trying again.");
  }
}
