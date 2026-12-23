import type { Pool } from "pg";
import type { Payments } from "../clients/stripe.ts";
import { countPayoutTry, findByPayoutId, markPaid, oldestWithStatus, setStatus, type Transfer } from "../repositories/transfers.ts";
import { PayoutError, type PayoutClient } from "../clients/waychit.ts";

const AT_ONCE = 5;
const MAX_TRIES = 10;
const UNPAID_MINUTES = 60; // longer than the 30 minutes a price is held

export function payoutService(pool: Pool, payments: Payments, payouts: PayoutClient, log = console) {
  async function fail(t: Transfer) {
    if (!(await setStatus(pool, t.id, "PAYOUT_FAILED", t.payoutId ?? undefined))) return;
    try {
      await payments.refund(t);
      await setStatus(pool, t.id, "REFUNDED");
    } catch (e) {
      log.error(`Refund failed for transfer ${t.id}, the retry job will try again`, e);
    }
  }

  async function apply(t: Transfer, providerStatus: string) {
    if (providerStatus === "succeeded") await setStatus(pool, t.id, "DELIVERED", t.payoutId ?? undefined);
    else if (providerStatus === "failed" || providerStatus === "reversed") await fail(t);
    else await setStatus(pool, t.id, "PAYOUT_PENDING", t.payoutId ?? undefined);
  }

  // A transfer left in PAID (balance empty, provider down, timeout) is retried by the retry job.
  async function send(t: Transfer) {
    try {
      const payout = await payouts.send(t);
      await apply({ ...t, payoutId: payout.id }, payout.status);
    } catch (e) {
      if (!(e instanceof PayoutError)) throw e;
      // Only a refused request can be final. A bad key, an outage or an empty balance is ours to fix, so the transfer waits.
      const refused = e.httpStatus === 409 || (e.httpStatus === 400 && !e.reason.toLowerCase().includes("balance"));
      await countPayoutTry(pool, t.id, e.reason);
      if (!refused) return log.warn(`Payout for ${t.id} waiting (${e.httpStatus}): ${e.reason}`);
      await settleRefused(t, e.reason);
    }
  }

  // Waychit also refuses a payout it already made, so ask before refunding: refunding a sent payout loses the money twice.
  async function settleRefused(t: Transfer, reason: string) {
    let made;
    try {
      made = await payouts.findByTransfer(t.id);
    } catch (e) {
      return log.warn(`Payout for ${t.id} refused but could not be looked up, waiting`, e);
    }
    if (made) return apply({ ...t, payoutId: made.id }, made.status);
    log.error(`Payout for ${t.id} rejected: ${reason}`);
    await fail(t);
  }

  // An open payment could be confirmed days later at the old rate, so it is closed.
  // If it turns out to be paid, Stripe's webhook never arrived and the money is sent now.
  async function settleUnpaid(t: Transfer) {
    const status = t.stripePaymentIntentId ? await payments.closeUnpaid(t.stripePaymentIntentId) : "canceled";
    if (status === "canceled") await setStatus(pool, t.id, "EXPIRED");
    if (status !== "succeeded") return;
    const paid = await markPaid(pool, t.stripePaymentIntentId!);
    if (paid) await send(paid);
  }

  async function forEachStuck(status: string, work: (t: Transfer) => Promise<void>, minutes = 1) {
    const stuck = await oldestWithStatus(pool, status, minutes);
    for (let i = 0; i < stuck.length; i += AT_ONCE) {
      const results = await Promise.allSettled(stuck.slice(i, i + AT_ONCE).map(work));
      for (const r of results) if (r.status === "rejected") log.error(`Retry of a ${status} transfer failed`, r.reason);
    }
  }

  return {
    send,
    apply,
    markPaid: (paymentIntentId: string) => markPaid(pool, paymentIntentId),
    // Waychit webhooks are not signed: the body is only a hint, the status is read back with our own key.
    async checkPayout(payoutId: string) {
      const t = await findByPayoutId(pool, payoutId);
      if (t) await apply(t, (await payouts.get(payoutId)).status);
    },
    // Safety net for missed webhooks, paused payouts and refunds Stripe did not take.
    async retryStuck() {
      // Giving up waits for the pass after the last try, so a slow payout has time to show up in the lookup first.
      await forEachStuck("PAID", (t) => (t.payoutTries >= MAX_TRIES ? settleRefused(t, `no luck after ${MAX_TRIES} tries`) : send(t)));
      await forEachStuck("PAYOUT_PENDING", async (t) => apply(t, (await payouts.get(t.payoutId!)).status));
      await forEachStuck("PAYOUT_FAILED", fail);
      await forEachStuck("CREATED", settleUnpaid, UNPAID_MINUTES);
    },
  };
}

export type PayoutService = ReturnType<typeof payoutService>;
