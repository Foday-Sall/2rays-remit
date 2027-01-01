import { randomUUID } from "node:crypto";
import { Router } from "express";
import type { Deps } from "../deps.ts";
import { BadRequest } from "../errors.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { requireVerified } from "../middleware/requireVerified.ts";
import { currentPricing } from "../repositories/pricing.ts";
import { leftCents, limitsOf, overLimit } from "../repositories/limits.ts";
import { misuse, tooManyUnpaid } from "../repositories/misuse.ts";
import { maySend } from "../repositories/pins.ts";
import { reserve } from "../repositories/reservePayment.ts";
import { attachPaymentIntent, createTransfer, findByClientKey, findTransfer, listTransfers, publicTransfer, type Transfer } from "../repositories/transfers.ts";
import { makeQuote } from "../services/payments/quote.ts";
import { checkRecipient, isSame } from "../services/payments/recipient.ts";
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
      // The app asks for these too, but only this check stops someone calling the API directly.
      const { rowCount } = await pool.query("select 1 from user_profiles where user_id = $1", [userId]);
      if (!rowCount) return void res.status(403).json({ error: "Add your legal name and date of birth first." });
      const b = parseBody(transferInput, req.body ?? {});
      const bank = checkRecipient(b);
      // The same key continues the same transfer. With other details it would charge for one they did not ask for.
      const again = (t: Transfer) => (isSame(t, b) ? res.json(publicTransfer(t)) : res.status(409).json({ error: "The details changed. Start again." }));
      const earlier = clientKey && (await findByClientKey(pool, userId, clientKey));
      if (earlier) return void again(earlier);
      // The PIN screen in the app is not enough: a stolen sign-in could call this directly.
      if (!(await maySend(pool, userId, res.locals.sessionId))) return void res.status(403).json({ error: "Enter your PIN to send.", code: "PIN_NEEDED" });
      const [pricing, limits, refused, unpaid] = await Promise.all([currentPricing(pool), limitsOf(pool, userId), misuse(pool, userId), tooManyUnpaid(pool, userId)]);
      const quote = makeQuote(b.sendUsd, { ...pricing, maxUsd: limits.maxCents / 100 });
      const over = refused ?? unpaid ?? overLimit(limits, quote.sendCents);
      if (over) throw new BadRequest(over);
      const id = randomUUID();
      const made = await createTransfer(pool, {
        id, userId, ...quote, channel: b.channel, clientKey,
        phoneNumber: bank ? null : b.phoneNumber ?? null, accountNumber: bank ? b.accountNumber ?? null : null, bankName: bank ? b.bankName ?? null : null,
        // A contact without a name arrives as its number, which is no name to give Waychit.
        recipientName: /\p{L}/u.test(b.recipientName ?? "") ? b.recipientName!.slice(0, 100) : null,
      });
      if (!made) return void again((await findByClientKey(pool, userId, clientKey!))!);
      res.status(201).json(publicTransfer(made));
    })
    .post("/transfers/:id/payment-intent", moneyLimiter, verified, async (req, res) => {
      const t = await mine(String(req.params.id), res.locals.userId);
      if (!t) return void res.status(404).json({ error: "Not found." });
      if (t.status === "EXPIRED") throw new BadRequest("This price has expired. Start again to get today's rate.");
      if (t.status !== "CREATED") throw new BadRequest("This transfer is already paid.");
      if (Date.now() - Date.parse(t.createdAt) > PRICE_HELD_MS) throw new BadRequest("This price has expired. Start again to get today's rate.");
      const { paymentMethodId } = parseBody(paymentMethodInput, req.body ?? {});
      await reserve(pool, t, payments.closeUnpaid);
      const intent = await payments.createPaymentIntent(t, paymentMethodId);
      if (!(await attachPaymentIntent(pool, t.id, intent.id))) {
        await payments.closeUnpaid(intent.id);
        throw new BadRequest("This transfer is closed. Start again.");
      }
      res.json({ clientSecret: intent.clientSecret });
    })
    .get("/transfers", async (_req, res) => void res.json(await listTransfers(pool, res.locals.userId)))
    .get("/transfers/limits", async (_req, res) => {
      const l = await limitsOf(pool, res.locals.userId);
      res.json({ maxUsd: l.maxCents / 100, dailyUsd: l.dailyCents / 100, monthlyUsd: l.monthlyCents / 100, leftUsd: leftCents(l) / 100 });
    })
    .get("/transfers/:id", async (req, res) => {
      const t = await mine(req.params.id, res.locals.userId);
      t ? res.json(publicTransfer(t)) : res.status(404).json({ error: "Not found." });
    });
};
