import type { Pool } from "pg";

// Kept apart from the prices, which anyone may read.
export async function currentRules(pool: Pool) {
  const { rows } = await pool.query("select daily_usd, monthly_usd, max_payout_gmd, daily_payout_gmd, block_on_dispute, codes_per_address, codes_per_hour from pricing_settings where id = 1");
  const r = rows[0];
  return { dailyUsd: Number(r.daily_usd), monthlyUsd: Number(r.monthly_usd), maxPayoutGmd: Number(r.max_payout_gmd), dailyPayoutGmd: Number(r.daily_payout_gmd), blockOnDispute: r.block_on_dispute as boolean, codesPerAddress: Number(r.codes_per_address), codesPerHour: Number(r.codes_per_hour) };
}
