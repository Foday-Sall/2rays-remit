import Stripe from "stripe";
import { BadRequest } from "../errors.ts";
import type { Transfer } from "../repositories/transfers.ts";
import { logger } from "../services/logger.ts";

// What Stripe itself says about a payment. feeCents is null until Stripe has worked it out.
export type PaymentCheck = { status: string; amountCents: number; currency: string; transferId?: string; feeCents: number | null };
type WebhookEvent = { type: string; paymentIntentId?: string };

export type Payments = {
  createPaymentIntent(t: Transfer, paymentMethodId: string): Promise<{ id: string; clientSecret: string }>;
  check(paymentIntentId: string): Promise<PaymentCheck>;
  closeUnpaid(paymentIntentId: string): Promise<string>; // the payment's status afterwards: "canceled", or "succeeded" if it was paid after all
  refund(t: Transfer): Promise<void>;
  verifyWebhook(payload: string, signature: string): WebhookEvent | null | Promise<WebhookEvent | null>;
};

export function stripePayments(secretKey: string, webhookSecret: string): Payments {
  const stripe = new Stripe(secretKey);
  return {
    // Idempotency keys tied to the transfer: a retried request can never create a second charge.
    async createPaymentIntent(t, paymentMethodId) {
      try {
        // Trying another card changes the same payment, so one transfer can never be charged twice.
        const intent = t.stripePaymentIntentId
          ? await stripe.paymentIntents.update(t.stripePaymentIntentId, { payment_method: paymentMethodId })
          : await stripe.paymentIntents.create(
              { amount: t.totalCents, currency: "usd", payment_method: paymentMethodId, allowed_payment_method_types: ["card"], metadata: { transferId: t.id } },
              { idempotencyKey: `pi-${t.id}` },
            );
        return { id: intent.id, clientSecret: intent.client_secret! };
      } catch (e: any) {
        // Only card messages are written for customers; the others can show parts of our key or setup.
        if (e?.type === "StripeCardError") throw new BadRequest(e.message);
        logger.error({ err: e, transferId: t.id }, "Payment could not be started");
        throw new BadRequest("Payment could not be started. Try again.");
      }
    },
    async check(paymentIntentId) {
      const p = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge.balance_transaction"] });
      const charge = p.latest_charge as Stripe.Charge | null;
      const settled = charge?.balance_transaction as Stripe.BalanceTransaction | null | undefined;
      return { status: p.status, amountCents: p.amount_received, currency: p.currency, transferId: p.metadata.transferId, feeCents: settled?.fee ?? null };
    },
    async closeUnpaid(paymentIntentId) {
      try {
        return (await stripe.paymentIntents.cancel(paymentIntentId)).status;
      } catch (e: any) {
        if (e?.code !== "payment_intent_unexpected_state") throw e;
        return (await stripe.paymentIntents.retrieve(paymentIntentId)).status;
      }
    },
    async refund(t) {
      await stripe.refunds.create({ payment_intent: t.stripePaymentIntentId! }, { idempotencyKey: `refund-${t.id}` }).catch((e) => {
        if (e?.code !== "charge_already_refunded") throw e;
      });
    },
    // Async on purpose: the Workers build of Stripe cannot check a signature the synchronous way.
    async verifyWebhook(payload, signature) {
      try {
        const event = await stripe.webhooks.constructEventAsync(payload, signature, webhookSecret);
        const object = event.data.object as { id?: string };
        return { type: event.type, paymentIntentId: object.id };
      } catch {
        return null;
      }
    },
  };
}
