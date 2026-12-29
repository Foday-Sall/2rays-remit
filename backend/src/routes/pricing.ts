import { Router } from "express";
import type { Deps } from "../deps.ts";
import { currentPricing } from "../repositories/pricing.ts";
import { makeQuote } from "../services/quote.ts";

// Public: the app shows the rate, limits and a quote before anyone signs in.
// Anyone can call these as often as they like, so the database is asked once every few seconds. A real transfer always reads the live price.
const KEEP_MS = 5000;

export const pricingRoutes = ({ pool }: Deps) => {
  let kept: { at: number; pricing: Awaited<ReturnType<typeof currentPricing>> } | undefined;
  const live = async () => {
    if (!kept || Date.now() - kept.at > KEEP_MS) kept = { at: Date.now(), pricing: await currentPricing(pool) };
    return kept.pricing;
  };
  return Router()
    .get("/pricing", async (_req, res) => void res.json(await live()))
    .get("/quote", async (req, res) => void res.json(makeQuote(Number(req.query.sendUsd), await live())));
};
