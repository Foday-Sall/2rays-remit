import type { Pool } from "pg";
import type { Pricing } from "../services/payments/quote.ts";

export async function currentPricing(pool: Pool): Promise<Pricing & { updatedAt: string }> {
  const { rows } = await pool.query("select * from pricing_settings where id = 1");
  const r = rows[0];
  return {
    rate: Number(r.rate), profitPct: Number(r.profit_pct), payoutPct: Number(r.payout_pct),
    stripePct: Number(r.stripe_pct), stripeFlatUsd: Number(r.stripe_flat_usd),
    minUsd: Number(r.min_usd), maxUsd: Number(r.max_usd), updatedAt: r.updated_at.toISOString(),
  };
}
