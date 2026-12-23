import type { Pool } from "pg";

// Only these two columns can be changed from outside; the others stay as the seed sets them.
const columns = { rate: "rate", feePercent: "profit_pct" } as const;
export type PricingField = keyof typeof columns;

export async function setPricingField(pool: Pool, field: PricingField, value: number, updatedBy: string) {
  await pool.query(`update pricing_settings set ${columns[field]} = $1, updated_at = now(), updated_by = $2 where id = 1`, [value, updatedBy]);
}
