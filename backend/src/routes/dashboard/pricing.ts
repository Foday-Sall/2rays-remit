import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { currentRules } from "../../repositories/rules.ts";
import { currentPricing } from "../../repositories/pricing.ts";
import { setPricing } from "../../repositories/pricingControl.ts";
import { parseBody } from "../../validation/parseBody.ts";
import { pricingInput } from "../../validation/schemas.ts";

const SETTINGS: Record<string, string> = {
  rate: "Rate", profitPct: "Our fee", payoutPct: "Waychit cost", stripePct: "Stripe percent", stripeFlatUsd: "Stripe fixed fee",
  minUsd: "Smallest amount", maxUsd: "Largest amount", dailyUsd: "Daily limit", monthlyUsd: "Monthly limit",
  maxPayoutGmd: "Largest payout by hand", dailyPayoutGmd: "Paid by hand in 24 hours", blockOnDispute: "Block on a dispute",
  codesPerAddress: "Codes per email or number", codesPerHour: "Codes in one hour",
  refundsPerDay: "Refunds per person in a day", cardTriesPerDay: "Cards per person in a day", holdRisky: "Hold risky cards",
};
const shown = (key: string, value: unknown) => (key.endsWith("Pct") ? `${+(Number(value) * 100).toFixed(3)}%` : String(value));
const changesOf = (before: Record<string, unknown>, after: Record<string, unknown>) =>
  Object.keys(SETTINGS).filter((k) => before[k] !== after[k]).map((k) => `${SETTINGS[k]} ${shown(k, before[k])} to ${shown(k, after[k])}`).join(", ");

export function pricingRoutes({ pool, tell = () => {} }: Deps) {
  const router = Router();

  const settings = async () => ({ ...(await currentPricing(pool)), ...(await currentRules(pool)) });
  router.get("/pricing", async (_req, res) => void res.json(await settings()));
  router.put("/pricing", async (req, res) => {
    const b = parseBody(pricingInput, req.body ?? {});
    const values = {
      rate: b.rate, feePercent: b.feePercent / 100, payoutPercent: b.payoutPercent / 100, stripePercent: b.stripePercent / 100,
      stripeFlat: b.stripeFlat, minUsd: b.minUsd, maxUsd: b.maxUsd,
      dailyUsd: b.dailyUsd, monthlyUsd: b.monthlyUsd, maxPayoutGmd: b.maxPayoutGmd, dailyPayoutGmd: b.dailyPayoutGmd, blockOnDispute: b.blockOnDispute,
      codesPerAddress: b.codesPerAddress, codesPerHour: b.codesPerHour, refundsPerDay: b.refundsPerDay, cardTriesPerDay: b.cardTriesPerDay, holdRisky: b.holdRisky,
    };
    const before = await settings();
    await setPricing(pool, values, `admin:${res.locals.admin}`.slice(0, 100));
    const after = await settings();
    const changes = changesOf(before, after);
    if (changes) {
      await audit(pool, res, "rates", "pricing", changes);
      tell(`Settings changed by ${res.locals.admin}\n${changes.replaceAll(", ", "\n")}`);
    }
    res.json(after);
  });

  return router;
}
