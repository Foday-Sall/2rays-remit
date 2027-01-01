import type { Pool } from "pg";
import type { Payments } from "../../clients/stripe.ts";
import { CLAIMED_AT_ONCE, claimStuck, countPayoutTry, findByPaymentIntent, findByPayoutId, holdTransfer, isByHand, markPaid, markSentByHand, noteWaiting, releaseTransfer, setByHand, setStatus, type Transfer } from "../../repositories/transfers.ts";
import { BadRequest } from "../../errors.ts";
import { PayoutError, type PayoutClient } from "../../clients/waychit.ts";
import { describe, usd } from "../telegram/send.ts";
import { followPayouts } from "./followPayouts.ts";
import { matches } from "./paymentProblem.ts";
import { whyWait } from "./whyWait.ts";
import { transferMessage } from "../messages/emails.ts";
import { logger } from "../system/logger.ts";
import type { Notify } from "../messages/notify.ts";

const AT_ONCE = 5;
const MAX_TRIES = 10;
const MAX_ROUNDS = 10;
const PRICE_HELD_MINUTES = 30; // after this an unpaid payment is closed, so an old rate cannot be paid later

export function payoutService(pool: Pool, payments: Payments, payouts: PayoutClient, log: Pick<typeof logger, "warn" | "error"> = logger, tell: (text: string) => void = () => {}, notify: Notify = () => {}) {
  const email = (kind: "paid" | "delivered" | "refunded", t: Transfer) => notify(t.userId, transferMessage(kind, t));
  const handMade = followPayouts(pool, payouts, log, tell);
  // A notice from Stripe is only a hint. Stripe is asked again with our own key, and the money must match the transfer.
  async function confirmPaid(paymentIntentId: string) {
    const t = await findByPaymentIntent(pool, paymentIntentId);
    if (t && t.status !== "CREATED") return null; // a repeated notice
    const p = await payments.check(paymentIntentId);
    if (p.status !== "succeeded") return null;
    if (!t) {
      if (p.transferId) tell(`CHECK THIS: a customer paid ${usd(p.amountCents)} but their transfer is gone. Refund it in Stripe: ${paymentIntentId}`);
      return null;
    }
    if (!matches(p, t)) {
      log.error(`Payment for transfer ${t.id} does not match it, nothing was sent`);
      tell(`CHECK THIS: a payment does not match its transfer. Nothing was sent.\n${describe(t)}`);
      return null;
    }
    const paid = await markPaid(pool, paymentIntentId, p.live);
    if (paid) email("paid", paid);
    if (paid) tell(`Payment received\n${describe(paid)}${p.feeCents === null ? "" : `\nStripe took ${usd(p.feeCents)}`}`);
    return paid;
  }

  async function fail(t: Transfer) {
    if (!(await setStatus(pool, t.id, "PAYOUT_FAILED", t.payoutId ?? undefined))) return;
    try {
      await payments.refund(t);
      if (await setStatus(pool, t.id, "REFUNDED")) { email("refunded", t); tell(`Payout failed, customer refunded\n${describe(t)}`); }
    } catch (e) {
      log.error({ err: e }, `Refund failed for transfer ${t.id}, the retry job will try again`);
      if (t.status !== "PAYOUT_FAILED") tell(`Refund did not go through yet, trying again every 2 minutes\n${describe(t)}`);
    }
  }

  async function apply(t: Transfer, providerStatus: string) {
    if (providerStatus === "succeeded") {
      if (await setStatus(pool, t.id, "DELIVERED", t.payoutId ?? undefined)) { email("delivered", t); tell(`Delivered\n${describe(t)}`); }
    }
    else if (providerStatus === "failed" || providerStatus === "reversed") await fail(t);
    else await setStatus(pool, t.id, "PAYOUT_PENDING", t.payoutId ?? undefined);
  }

  async function stillPaid(t: Transfer) {
    const problem = await whyWait(pool, payments, log, t);
    if (!problem) return true;
    if (problem.refunded) await settleRefused(t, problem.reason);
    else if (await noteWaiting(pool, t.id, problem.reason)) tell(`Not sent: ${problem.reason}\n${describe(t)}`);
    await releaseTransfer(pool, t.id);
    return false;
  }

  // Returns false when someone else is paying it at this moment.
  async function send(t: Transfer) {
    if (!(await holdTransfer(pool, t.id))) return false;
    if (await isByHand(pool, t.id)) { await releaseTransfer(pool, t.id); return true; }
    try {
      // A test card must never send real money, not even after the switch to a live Stripe key.
      if (!t.live) throw new PayoutError(401, "This was a Stripe test payment, so no real money is sent for it.");
      if (!(await stillPaid(t))) return true;
      const payout = await payouts.send(t);
      await apply({ ...t, payoutId: payout.id }, payout.status);
    } catch (e) {
      if (!(e instanceof PayoutError)) throw e;
      // Only a refused request can be final. A bad key, an outage or an empty balance is ours to fix, so the transfer waits.
      const refused = e.httpStatus === 409 || (e.httpStatus === 400 && !e.reason.toLowerCase().includes("balance"));
      await countPayoutTry(pool, t.id, e.reason);
      if (!refused) {
        if (t.payoutTries === 0) tell(`Payout waiting: ${e.reason.slice(0, 200)}\n${describe(t)}`);
        log.warn(`Payout for ${t.id} waiting (${e.httpStatus}): ${e.reason}`);
        // Waychit clearly said no, so it can be tried again at once. After silence the hold stays: it may have gone through.
        if (e.httpStatus !== null && e.httpStatus < 500) await releaseTransfer(pool, t.id);
        return true;
      }
      await settleRefused(t, e.reason);
    }
    return true;
  }

  // Waychit also refuses a payout it already made, so ask before refunding: refunding a sent payout loses the money twice.
  async function settleRefused(t: Transfer, reason: string) {
    let made;
    try {
      made = await payouts.findByTransfer(t.id);
    } catch (e) {
      return log.warn({ err: e }, `Payout for ${t.id} refused but could not be looked up, waiting`);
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
    const paid = await confirmPaid(t.stripePaymentIntentId!);
    if (paid) await send(paid);
  }

  async function giveUp(t: Transfer) {
    if (t.live && (await holdTransfer(pool, t.id))) await settleRefused(t, `no luck after ${MAX_TRIES} tries`);
  }

  async function forEachStuck(status: string, work: (t: Transfer) => Promise<unknown>, madeMinutes = 0) {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const stuck = await claimStuck(pool, status, 1, madeMinutes);
      for (let i = 0; i < stuck.length; i += AT_ONCE) {
        const results = await Promise.allSettled(stuck.slice(i, i + AT_ONCE).map(work));
        for (const r of results) if (r.status === "rejected") log.error({ err: r.reason }, `Retry of a ${status} transfer failed`);
      }
      if (stuck.length < CLAIMED_AT_ONCE) return;
    }
  }

  // Before an admin pays or refunds by hand: if Waychit already has this payout, doing either loses the money twice.
  async function notAtWaychit(t: Transfer) {
    if (!t.live) return;
    let made;
    try {
      made = await payouts.findByTransfer(t.id);
    } catch (e) {
      if (e instanceof PayoutError && (e.httpStatus === 401 || e.httpStatus === 403)) return;
      throw new BadRequest("Waychit could not be asked right now, so nothing was changed. Try again shortly.");
    }
    if (!made) return;
    await apply({ ...t, payoutId: made.id }, made.status);
    throw new BadRequest("Waychit already has a payout for this transfer. Nothing else was done.");
  }

  async function byHand(t: Transfer, work: () => Promise<void>) {
    if (!(await holdTransfer(pool, t.id))) throw new BadRequest("This transfer is being sent right now. Look again in a minute.");
    try {
      await notAtWaychit(t);
      await work();
    } finally {
      await releaseTransfer(pool, t.id);
    }
  }

  return {
    send,
    sentByHand: (t: Transfer, reference: string) => byHand(t, async () => {
      if (!(await markSentByHand(pool, t.id, reference))) throw new BadRequest("That receipt number is already used, or the transfer is no longer waiting.");
      email("delivered", t);
      tell(`Sent by hand\n${describe(t)}`);
    }),
    // Taken before the admin moves any money, and only if no payout already exists.
    claimByHand: (t: Transfer) => byHand(t, async () => void (await setByHand(pool, t.id, true))),
    refundByHand: (t: Transfer) => byHand(t, () => fail(t)),
    apply,
    confirmPaid,
    async checkPayout(payoutId: string) {
      const t = await findByPayoutId(pool, payoutId);
      if (t) return apply(t, (await payouts.get(payoutId)).status);
      await handMade.check(payoutId);
    },
    async retryStuck() {
      // Giving up waits for the pass after the last try, so a slow payout has time to show up in the lookup first.
      await forEachStuck("PAID", (t) => (t.payoutTries >= MAX_TRIES ? giveUp(t) : send(t)));
      await forEachStuck("PAYOUT_PENDING", async (t) => apply(t, (await payouts.get(t.payoutId!)).status));
      await forEachStuck("PAYOUT_FAILED", fail);
      await forEachStuck("CREATED", settleUnpaid, PRICE_HELD_MINUTES);
      await handMade.follow();
    },
  };
}

export type PayoutService = ReturnType<typeof payoutService>;
