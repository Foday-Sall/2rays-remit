import type { Pool } from "pg";

const columns = {
  rate: "rate", feePercent: "profit_pct", payoutPercent: "payout_pct",
  stripePercent: "stripe_pct", stripeFlat: "stripe_flat_usd", minUsd: "min_usd", maxUsd: "max_usd",
  dailyUsd: "daily_usd", monthlyUsd: "monthly_usd", maxPayoutGmd: "max_payout_gmd", dailyPayoutGmd: "daily_payout_gmd", blockOnDispute: "block_on_dispute",
  codesPerAddress: "codes_per_address", codesPerHour: "codes_per_hour",
  refundsPerDay: "refunds_per_day", cardTriesPerDay: "card_tries_per_day", holdRisky: "hold_risky",
} as const;
export type PricingField = keyof typeof columns;

// All in one statement, so a customer never sees half of a change.
export async function setPricing(pool: Pool, values: Partial<Record<PricingField, number | boolean>>, updatedBy: string) {
  const fields = Object.keys(values) as PricingField[];
  const sets = fields.map((field, i) => `${columns[field]} = $${i + 1}`).join(", ");
  await pool.query(`update pricing_settings set ${sets}, updated_at = now(), updated_by = $${fields.length + 1} where id = 1`, [...fields.map((f) => values[f]), updatedBy]);
}
