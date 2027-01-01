import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { BadRequest } from "../../errors.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { claimPayout, finishPayout, listPayouts, savePayout } from "../../repositories/adminPayouts.ts";
import { currentRules } from "../../repositories/rules.ts";
import { payByHand } from "../../services/payouts/payByHand.ts";
import { checkRecipient } from "../../services/payments/recipient.ts";
import { parseBody } from "../../validation/parseBody.ts";
import { payoutInput } from "../../validation/schemas.ts";

export function payoutRoutes({ pool, waychit, tell = () => {} }: Deps) {
  const router = Router();

  router.get("/payouts", async (_req, res) => void res.json(await listPayouts(pool)));

  // The dashboard makes the id once, so pressing twice pays once.
  router.post("/payouts", async (req, res) => {
    const b = parseBody(payoutInput, req.body ?? {});
    const bank = checkRecipient(b);
    // A bank has only an account number, a wallet only a phone number.
    const phone = bank ? null : b.phoneNumber!, account = bank ? b.accountNumber! : null;
    const to = `${b.channel} ...${(account ?? phone)!.slice(-3)}`;
    const { maxPayoutGmd } = await currentRules(pool);
    if (b.amountGmd > maxPayoutGmd) throw new BadRequest(`One payout can be at most D ${maxPayoutGmd.toLocaleString("en-US")}.`);
    if (!waychit) throw new BadRequest("Waychit is not set up.");
    const p = await savePayout(pool, { ...b, phoneNumber: phone ?? undefined, accountNumber: account ?? undefined }, res.locals.admin);
    if (p.channel !== b.channel || p.phone_number !== phone || p.account_number !== account || Number(p.amount_gmd) !== b.amountGmd) {
      throw new BadRequest("This form was already used for another payout. Start a new one.");
    }
    if (p.status === "succeeded") return void res.json(p);
    // A failed one gave its confirmation number back, so another payout may be using it by now.
    if (p.status === "failed" || p.status === "reversed") throw new BadRequest("This payout failed. Start a new one.");
    if (!(await claimPayout(pool, b.id))) throw new BadRequest("This payout is being sent right now. Look again in a minute.");
    await audit(pool, res, "payout", b.id, `D ${b.amountGmd} ${to}${b.paidBy ? `, ${b.paidBy} $${b.receivedUsd}` : ""}`);
    const result = await payByHand(waychit, p);
    const saved = await finishPayout(pool, b.id, result);
    tell(`Payout by hand from ${res.locals.admin}\nD ${b.amountGmd} to ${to}\nWaychit says: ${result.status}`);
    res.json(saved);
  });

  return router;
}
