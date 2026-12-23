import express, { Router } from "express";
import type { Deps } from "../deps.ts";

// Stripe and Waychit call these themselves: no sign-in, they prove who they are another way.
export const webhookRoutes = ({ payments, payouts }: Deps) =>
  Router()
    // Stripe signs the exact bytes it sent, so this route needs the raw body.
    .post("/webhooks/stripe", express.raw({ type: "*/*" }), async (req, res) => {
      const event = payments.verifyWebhook(String(req.body ?? ""), req.header("Stripe-Signature") ?? "");
      if (!event) return void res.sendStatus(400);
      const paid = event.type === "payment_intent.succeeded" && event.paymentIntentId ? await payouts.markPaid(event.paymentIntentId) : null;
      // Answer once PAID is saved: Waychit can be slow, and the retry job sends it if this stops half way.
      res.sendStatus(200);
      if (paid) await payouts.send(paid);
    })
    // Not signed: the body is only a hint, the status is read back from Waychit.
    .post("/webhooks/waychit", express.json(), async (req, res) => {
      const payoutId = req.body?.data?.id;
      if (typeof payoutId !== "string") return void res.sendStatus(400);
      await payouts.checkPayout(payoutId);
      res.sendStatus(200);
    });
