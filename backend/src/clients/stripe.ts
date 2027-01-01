import Stripe from "stripe";
import { BadRequest } from "../errors.ts";
import type { Transfer } from "../repositories/transfers.ts";
import { logger } from "../services/system/logger.ts";

// feeCents is null until Stripe has worked it out.
export type PaymentCheck = { status: string; amountCents: number; currency: string; transferId?: string; feeCents: number | null; live: boolean; refundedCents: number; disputed: boolean; risky?: boolean };
type WebhookEvent = { type: string; paymentIntentId?: string; disputeId?: string };
export type Dispute = { id: string; paymentIntentId: string | null; amountCents: number; currency: string; reason: string; status: string; dueBy: string | null; createdAt: string };

export const PAYMENT_FILTERS = { succeeded: 'status:"succeeded"', failed: 'status:"failed"', refunded: 'refunded:"true"', disputed: 'disputed:"true"' };
export type PaymentFilter = keyof typeof PAYMENT_FILTERS | "";
export type PaymentRow = {
  id: string; paymentIntentId: string | null; status: string; amountCents: number; refundedCents: number; feeCents: number | null; currency: string;
  card: string | null; wallet: string | null; failure: string | null; disputed: boolean; createdAt: string;
};
export type StripeBalance = { test: boolean; availableCents: number; pendingCents: number; payouts: { id: string; amountCents: number; status: string; arrives: string; failure: string | null }[] };

export type Payments = {
  createPaymentIntent(t: Transfer, paymentMethodId: string): Promise<{ id: string; clientSecret: string }>;
  check(paymentIntentId: string): Promise<PaymentCheck>;
  closeUnpaid(paymentIntentId: string): Promise<string>; // "canceled", or "succeeded" if it was paid after all
  refund(t: Transfer): Promise<void>;
  recentRefunds(): Promise<{ failed: string[]; done: string[] }>; // payment ids. Failed: the bank sent the refund back
  list(filter: PaymentFilter, after?: string): Promise<{ payments: PaymentRow[]; next: string | null }>;
  balance(): Promise<StripeBalance>;
  dispute(id: string): Promise<Dispute>;
  recentDisputes(): Promise<Dispute[]>;
  verifyWebhook(payload: string, signature: string): WebhookEvent | null | Promise<WebhookEvent | null>;
};

const PAGE = 50;
// A transfer is held for two minutes while it is paid or sent, so Stripe must answer well within that.
const QUICK = { timeout: 8_000, maxNetworkRetries: 1 };
const iso = (seconds: number) => new Date(seconds * 1000).toISOString();
const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : x?.id ?? null);

function toRow(c: Stripe.Charge): PaymentRow {
  const card = c.payment_method_details?.card;
  const settled = c.balance_transaction as Stripe.BalanceTransaction | null;
  return {
    id: c.id, paymentIntentId: idOf(c.payment_intent), status: c.status, amountCents: c.amount, refundedCents: c.amount_refunded,
    feeCents: settled && typeof settled === "object" ? settled.fee : null, currency: c.currency,
    card: card ? `${card.brand ?? "card"} ${card.last4 ?? ""}`.trim() : null, wallet: card?.wallet?.type ?? null,
    failure: c.status === "failed" ? c.failure_message ?? c.outcome?.seller_message ?? null : null, disputed: c.disputed, createdAt: iso(c.created),
  };
}
const toDispute = (d: Stripe.Dispute): Dispute => ({
  id: d.id, paymentIntentId: idOf(d.payment_intent), amountCents: d.amount, currency: d.currency, reason: d.reason, status: d.status,
  dueBy: d.evidence_details?.due_by ? iso(d.evidence_details.due_by) : null, createdAt: iso(d.created),
});
const usdOf = (amounts: { currency: string; amount: number }[]) => amounts.filter((a) => a.currency === "usd").reduce((sum, a) => sum + a.amount, 0);

export function stripePayments(secretKey: string, webhookSecret: string): Payments {
  const stripe = new Stripe(secretKey);
  const liveKey = /^[sr]k_live_/.test(secretKey);
  return {
    // One key per transfer, so a retry can never charge twice.
    async createPaymentIntent(t, paymentMethodId) {
      try {
        // Another card changes the same payment instead of making a second one.
        const intent = t.stripePaymentIntentId
          ? await stripe.paymentIntents.update(t.stripePaymentIntentId, { payment_method: paymentMethodId }, QUICK)
          : await stripe.paymentIntents.create(
              { amount: t.totalCents, currency: "usd", payment_method: paymentMethodId, allowed_payment_method_types: ["card"], metadata: { transferId: t.id } },
              { idempotencyKey: `pi-${t.id}`, ...QUICK },
            );
        return { id: intent.id, clientSecret: intent.client_secret! };
      } catch (e: any) {
        if (e?.code === "payment_intent_unexpected_state") throw new BadRequest("This payment is already going through. Look at your transfers in a minute.");
        // Only card messages are written for customers; the others can show parts of our key or setup.
        if (e?.type === "StripeCardError") throw new BadRequest(e.message);
        logger.error({ err: e, transferId: t.id }, "Payment could not be started");
        throw new BadRequest("Payment could not be started. Try again.");
      }
    },
    async check(paymentIntentId) {
      const p = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge.balance_transaction"] }, QUICK);
      const charge = p.latest_charge as Stripe.Charge | null;
      const settled = charge?.balance_transaction as Stripe.BalanceTransaction | null | undefined;
      // Stripe keeps "disputed" on a payment even after the dispute is won, so the dispute itself is read.
      const disputes = charge?.disputed ? (await stripe.disputes.list({ payment_intent: p.id, limit: 10 }, QUICK)).data : [];
      return { status: p.status, amountCents: p.amount_received, currency: p.currency, transferId: p.metadata.transferId, feeCents: settled?.fee ?? null, live: p.livemode,
        risky: ["elevated", "highest"].includes(charge?.outcome?.risk_level ?? ""), refundedCents: charge?.amount_refunded ?? 0, disputed: disputes.some((d) => !["won", "warning_closed"].includes(d.status)) };
    },
    async closeUnpaid(paymentIntentId) {
      try {
        return (await stripe.paymentIntents.cancel(paymentIntentId, {}, QUICK)).status;
      } catch (e: any) {
        if (e?.code !== "payment_intent_unexpected_state") throw e;
        return (await stripe.paymentIntents.retrieve(paymentIntentId, {}, QUICK)).status;
      }
    },
    async refund(t) {
      if (liveKey && !t.live) return; // a test payment took no real money, and a live key cannot see it
      await stripe.refunds.create({ payment_intent: t.stripePaymentIntentId! }, { idempotencyKey: `refund-${t.id}` }).catch((e) => {
        if (e?.code !== "charge_already_refunded") throw e;
      });
    },
    async recentRefunds() {
      const failed: string[] = [], done: string[] = [];
      // A bank can take up to 30 days to send one back.
      for await (const r of stripe.refunds.list({ limit: 100, created: { gte: Math.floor(Date.now() / 1000) - 45 * 86_400 } })) {
        const payment = idOf(r.payment_intent);
        if (payment && r.status !== "canceled") (r.status === "failed" ? failed : done).push(payment);
      }
      return { failed, done };
    },
    // The plain list is always up to date; Stripe's search can be a minute behind.
    async list(filter, after) {
      const expand = ["data.balance_transaction"];
      if (filter) {
        const found = await stripe.charges.search({ query: PAYMENT_FILTERS[filter], limit: PAGE, expand, ...(after && { page: after }) });
        return { payments: found.data.map(toRow), next: found.next_page };
      }
      const all = await stripe.charges.list({ limit: PAGE, expand, ...(after && { starting_after: after }) });
      return { payments: all.data.map(toRow), next: all.has_more ? all.data.at(-1)!.id : null };
    },
    async balance() {
      const [now, payouts] = await Promise.all([stripe.balance.retrieve(), stripe.payouts.list({ limit: 5 })]);
      return {
        test: !now.livemode, availableCents: usdOf(now.available), pendingCents: usdOf(now.pending),
        payouts: payouts.data.map((p) => ({ id: p.id, amountCents: p.amount, status: p.status, arrives: iso(p.arrival_date), failure: p.failure_message ?? null })),
      };
    },
    dispute: async (id) => toDispute(await stripe.disputes.retrieve(id)),
    recentDisputes: async () => (await stripe.disputes.list({ limit: 100 })).data.map(toDispute),
    // Workers can only check a signature with the async version.
    async verifyWebhook(payload, signature) {
      try {
        const event = await stripe.webhooks.constructEventAsync(payload, signature, webhookSecret);
        const object = event.data.object as { id?: string };
        return event.type.startsWith("charge.dispute.") ? { type: event.type, disputeId: object.id } : { type: event.type, paymentIntentId: object.id };
      } catch {
        return null;
      }
    },
  };
}
