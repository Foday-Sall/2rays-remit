import { Router } from "express";
import type { Deps } from "../deps.ts";
import { currentPricing } from "../repositories/pricing.ts";
import { makeQuote } from "../services/quote.ts";

// Public: the app shows the rate, limits and a quote before anyone signs in.
export const pricingRoutes = ({ pool }: Deps) =>
  Router()
    .get("/pricing", async (_req, res) => void res.json(await currentPricing(pool)))
    .get("/quote", async (req, res) => void res.json(makeQuote(Number(req.query.sendUsd), await currentPricing(pool))));
