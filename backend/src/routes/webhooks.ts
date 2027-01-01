import express, { Router } from "express";
import type { Deps } from "../deps.ts";
import { cardFailed } from "../services/payments/cardFailed.ts";
import { runAfter } from "../services/system/background.ts";

export const webhookRoutes = ({ pool, payments, payouts, disputes, tell, background = runAfter }: Deps) =>
  Router()
    // Stripe signs the exact bytes it sent, so this route needs the raw body.
    .post("/webhooks/stripe", express.raw({ type: "*/*" }), async (req, res) => {
      const event = await payments.verifyWebhook(String(req.body ?? ""), req.header("Stripe-Signature") ?? "");
      if (!event) return void res.sendStatus(400);
      if (event.disputeId) await disputes?.check(event.disputeId);
      if (event.type === "payment_intent.payment_failed" && event.paymentIntentId) await cardFailed(pool, payments, event.paymentIntentId, tell);
      const paid = event.type === "payment_intent.succeeded" && event.paymentIntentId ? await payouts.confirmPaid(event.paymentIntentId) : null;
      // If Stripe cannot be asked right now this fails, and Stripe sends the notice again later.
      // Answered once PAID is saved. Waychit can be slow, and the retry job sends it if this stops half way.
      res.sendStatus(200);
      if (paid) background(payouts.send(paid));
    })
    // Not signed, so the body is only a hint: the status is read back from Waychit.
    .post("/webhooks/waychit", express.json(), async (req, res) => {
      const payoutId = req.body?.data?.id;
      if (typeof payoutId !== "string" || !/^[\w:.-]{1,100}$/.test(payoutId)) return void res.sendStatus(400);
      await payouts.checkPayout(payoutId);
      res.sendStatus(200);
    });
