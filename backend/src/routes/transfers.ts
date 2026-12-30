import { randomUUID } from "node:crypto";
import { Router } from "express";
import type { Deps } from "../deps.ts";
import { BadRequest } from "../errors.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { requireVerified } from "../middleware/requireVerified.ts";
import { currentPricing } from "../repositories/pricing.ts";
import { leftCents, limitsOf, overLimit, reserve } from "../repositories/limits.ts";
import { attachPaymentIntent, createTransfer, findByClientKey, findTransfer, listTransfers, publicTransfer } from "../repositories/transfers.ts";
import { makeQuote } from "../services/quote.ts";
import { checkRecipient } from "../services/recipient.ts";
import { parseBody } from "../validation/parseBody.ts";
import { paymentMethodInput, transferInput } from "../validation/schemas.ts";

// Without this, someone could save a transfer on a good day and pay for it weeks later at the old rate.
const PRICE_HELD_MS = 30 * 60_000;

export const transferRoutes = (deps: Deps) => {
  const { pool, payments } = deps;
  const moneyLimiter = (deps.limiter ?? makeUserLimiter)();
  const verified = requireVerified(deps);

  // Someone else's transfer looks the same as one that does not exist.
  const mine = async (id: string, userId: string) => {
    const t = await findTransfer(pool, id);
    return t && t.userId === userId ? t : null;
  };

  return Router()
    .use("/transfers", requireSignIn(deps))
    // The server prices the transfer itself; nothing the app says about amounts is trusted.
    .post("/transfers", moneyLimiter, verified, async (req, res) => {
      const userId = res.locals.userId as string;
      const clientKey = req.get("Idempotency-Key")?.slice(0, 64) || null;
      if (clientKey) {
        const earlier = await findByClientKey(pool, userId, clientKey);
        if (earlier) return void res.json(publicTransfer(earlier));
      }
      // The app asks for these first, but only a check here stops someone calling the API directly (no name, under 18).
      const { rowCount } = await pool.query("select 1 from user_profiles where user_id = $1", [userId]);
      if (!rowCount) return void res.status(403).json({ error: "Add your legal name and date of birth first." });
      const b = parseBody(transferInput, req.body ?? {});
      const bank = checkRecipient(b);
      const [pricing, limits] = await Promise.all([currentPricing(pool), limitsOf(pool, userId)]);
      const quote = makeQuote(b.sendUsd, { ...pricing, maxUsd: limits.maxCents / 100 }); // the customer's own largest amount, if they have one
      const over = overLimit(limits, quote.sendCents);
      if (over) throw new BadRequest(over);
      const id = randomUUID();
      const made = await createTransfer(pool, {
        id, userId, ...quote, channel: b.channel, clientKey,
        phoneNumber: bank ? null : b.phoneNumber ?? null, accountNumber: bank ? b.accountNumber ?? null : null, bankName: bank ? b.bankName ?? null : null,
        // A contact saved without a name arrives as its number, which is not a name to give Waychit.
        recipientName: /\p{L}/u.test(b.recipientName ?? "") ? b.recipientName!.slice(0, 100) : null,
      });
      if (!made) return void res.json(publicTransfer((await findByClientKey(pool, userId, clientKey!))!));
      res.status(201).json(publicTransfer(made));
    })
    // Called from the app's Stripe sheet confirm step; returns the client secret the sheet confirms with.
    .post("/transfers/:id/payment-intent", moneyLimiter, verified, async (req, res) => {
      const t = await mine(String(req.params.id), res.locals.userId);
      if (!t) return void res.status(404).json({ error: "Not found." });
      if (t.status === "EXPIRED") throw new BadRequest("This price has expired. Start again to get today's rate.");
      if (t.status !== "CREATED") throw new BadRequest("This transfer is already paid.");
      if (Date.now() - Date.parse(t.createdAt) > PRICE_HELD_MS) throw new BadRequest("This price has expired. Start again to get today's rate.");
      const { paymentMethodId } = parseBody(paymentMethodInput, req.body ?? {});
      await reserve(pool, t, payments.closeUnpaid);
      const intent = await payments.createPaymentIntent(t, paymentMethodId);
      await attachPaymentIntent(pool, t.id, intent.id);
      res.json({ clientSecret: intent.clientSecret });
    })
    .get("/transfers", async (_req, res) => void res.json(await listTransfers(pool, res.locals.userId)))
    // What this person may send right now, so the app never offers an amount that would be refused.
    .get("/transfers/limits", async (_req, res) => {
      const l = await limitsOf(pool, res.locals.userId);
      res.json({ maxUsd: l.maxCents / 100, dailyUsd: l.dailyCents / 100, monthlyUsd: l.monthlyCents / 100, leftUsd: leftCents(l) / 100 });
    })
    .get("/transfers/:id", async (req, res) => {
      const t = await mine(req.params.id, res.locals.userId);
      t ? res.json(publicTransfer(t)) : res.status(404).json({ error: "Not found." });
    });
};
