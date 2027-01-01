import { Router } from "express";
import type { Deps } from "../deps.ts";
import { currentPricing } from "../repositories/pricing.ts";
import { makeQuote } from "../services/payments/quote.ts";

// Public: shown before anyone signs in. One fee rate and one fixed amount, so our costs and margin stay private.
const forEveryone = (p: Awaited<ReturnType<typeof currentPricing>>) => ({
  rate: p.rate, minUsd: p.minUsd, maxUsd: p.maxUsd, updatedAt: p.updatedAt,
  feePct: (1 + p.payoutPct + p.profitPct) / (1 - p.stripePct) - 1,
  feeFlatUsd: p.stripeFlatUsd / (1 - p.stripePct),
});

// Kept for a few seconds to spare the database. A real transfer always reads the live price.
const KEEP_MS = 5000;

export const pricingRoutes = ({ pool }: Deps) => {
  let kept: { at: number; pricing: ReturnType<typeof currentPricing> } | undefined;
  // The question is kept, not the answer, so a crowd arriving together still asks the database once.
  const live = () => {
    if (!kept || Date.now() - kept.at > KEEP_MS) kept = { at: Date.now(), pricing: currentPricing(pool) };
    kept.pricing.catch(() => { kept = undefined; });
    return kept.pricing;
  };
  return Router()
    // The landing page reads this too.
    .get("/pricing", async (_req, res) => void res.set("Access-Control-Allow-Origin", "*").json(forEveryone(await live())))
    .get("/quote", async (req, res) => void res.json(makeQuote(Number(req.query.sendUsd), await live())));
};
