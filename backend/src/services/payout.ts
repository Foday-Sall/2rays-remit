import type { Pool } from "pg";
import type { Payments } from "../clients/stripe.ts";
import { CLAIMED_AT_ONCE, claimStuck, countPayoutTry, findByPaymentIntent, findByPayoutId, holdTransfer, markPaid, markSentByHand, releaseTransfer, setStatus, type Transfer } from "../repositories/transfers.ts";
import { BadRequest } from "../errors.ts";
import { PayoutError, type PayoutClient } from "../clients/waychit.ts";
import { describe, usd } from "./telegramNotify.ts";
import { transferMessage } from "./emails.ts";
import { logger } from "./logger.ts";
import type { Notify } from "./notify.ts";

const AT_ONCE = 5;
const MAX_TRIES = 10;
const MAX_ROUNDS = 10;
const UNPAID_MINUTES = 60; // longer than the 30 minutes a price is held
const OVER: Record<string, string> = { succeeded: "arrived", failed: "did not go through, the money stays in your Waychit balance", reversed: "was sent back to your Waychit balance" };

export function payoutService(pool: Pool, payments: Payments, payouts: PayoutClient, log: Pick<typeof logger, "warn" | "error"> = logger, tell: (text: string) => void = () => {}, notify: Notify = () => {}) {
  const email = (kind: "paid" | "delivered" | "refunded", t: Transfer) => notify(t.userId, transferMessage(kind, t));
  // A notice from Stripe is only a hint. Stripe is asked again with our own key, and the money must match the transfer.
  async function confirmPaid(paymentIntentId: string) {
    const t = await findByPaymentIntent(pool, paymentIntentId);
    if (t?.status !== "CREATED") return null; // unknown, or a repeated notice
    const p = await payments.check(paymentIntentId);
    if (p.status !== "succeeded") return null;
    if (p.amountCents !== t.totalCents || p.currency !== "usd" || p.transferId !== t.id) {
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

  // Returns false when someone else is paying it at this moment.
  async function send(t: Transfer) {
    if (!(await holdTransfer(pool, t.id))) return false;
    try {
      // A test card must never send real money, not even after the switch to a live Stripe key.
      if (!t.live) throw new PayoutError(401, "This was a Stripe test payment, so no real money is sent for it.");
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

  async function forEachStuck(status: string, work: (t: Transfer) => Promise<unknown>, minutes = 1) {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const stuck = await claimStuck(pool, status, minutes);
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

  // "claimed" is set by the job: if the payout changed meanwhile, its answer is old.
  async function saveByHand(id: string, made: { status: string; id: string | null }, error: string | null, claimed: string | null = null) {
    const { rows: [p] } = await pool.query(
      `update admin_payouts set status = $2, payout_id = coalesce($3, payout_id), error = $4, updated_at = now()
       where id = $1 and status <> $2 and ($5::text is null or updated_at::text = $5) returning *`,
      [id, made.status.slice(0, 20), made.id, error, claimed],
    );
    if (p && OVER[p.status]) tell(`A payout made by hand ${OVER[p.status]}\nD ${p.amount_gmd} to ${p.channel} ...${(p.phone_number ?? "").slice(-3)}`);
  }

  // A hand-made payout can time out, and only Waychit knows how it ended, so it is asked until the payout is over.
  // It is never sent again from here: that is the admin's choice.
  async function followByHand() {
    const { rows } = await pool.query(
      `update admin_payouts set updated_at = now() where id in (
         select id from admin_payouts where status not in ('succeeded', 'failed', 'reversed')
           and updated_at < now() - interval '2 minutes' and created_at > now() - interval '7 days'
         order by updated_at limit ${CLAIMED_AT_ONCE} for update skip locked
       ) returning id, payout_id, updated_at::text as claimed, created_at < now() - interval '10 minutes' as old`,
    );
    for (const p of rows) {
      try {
        const made = p.payout_id ? await payouts.get(p.payout_id) : await payouts.findByTransfer(p.id);
        if (made) await saveByHand(p.id, made, null, p.claimed);
        else if (p.old) await saveByHand(p.id, { status: "failed", id: null }, "Waychit never received it, so nothing was sent.", p.claimed);
      } catch (e) {
        log.warn({ err: e }, `Hand-made payout ${p.id} could not be looked up, waiting`);
      }
    }
  }

  return {
    send,
    sentByHand: (t: Transfer, reference: string) => byHand(t, async () => {
      if (!(await markSentByHand(pool, t.id, reference))) throw new BadRequest("That receipt number is already used, or the transfer is no longer waiting.");
      email("delivered", t);
      tell(`Sent by hand\n${describe(t)}`);
    }),
    refundByHand: (t: Transfer) => byHand(t, () => fail(t)),
    apply,
    confirmPaid,
    async checkPayout(payoutId: string) {
      const t = await findByPayoutId(pool, payoutId);
      if (t) return apply(t, (await payouts.get(payoutId)).status);
      const { rows } = await pool.query("select id from admin_payouts where payout_id = $1", [payoutId]);
      if (rows[0]) await saveByHand(rows[0].id, await payouts.get(payoutId), null);
    },
    async retryStuck() {
      // Giving up waits for the pass after the last try, so a slow payout has time to show up in the lookup first.
      await forEachStuck("PAID", (t) => (t.payoutTries >= MAX_TRIES ? giveUp(t) : send(t)));
      await forEachStuck("PAYOUT_PENDING", async (t) => apply(t, (await payouts.get(t.payoutId!)).status));
      await forEachStuck("PAYOUT_FAILED", fail);
      await forEachStuck("CREATED", settleUnpaid, UNPAID_MINUTES);
      await followByHand();
    },
  };
}

export type PayoutService = ReturnType<typeof payoutService>;
