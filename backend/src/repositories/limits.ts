import type { Pool, PoolClient } from "pg";
import { samePerson } from "./person.ts";

// A day is the last 24 hours and a month the last 30 days, so time zones do not matter.
export type Limits = { maxCents: number; dailyCents: number; monthlyCents: number; dayCents: number; monthCents: number; carried: boolean };

const cents = (usd: unknown) => Math.round(Number(usd) * 100);
const dollars = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

// Payments that may be paid at any moment. One without a Stripe payment after a minute never started.
export const OPEN = "status = 'CREATED' and (stripe_payment_intent_id is not null and paying_since is not null or paying_since > now() - interval '1 minute')";

// A lower limit follows the person to a new account, until an admin sets one there.
export async function limitsOf(db: Pool | PoolClient, userId: string, withOpenExcept?: string): Promise<Limits> {
  const { rows } = await db.query(
    `select coalesce(c.max_usd, least(p.max_usd, o.max_usd)) as max, coalesce(c.daily_usd, least(p.daily_usd, o.daily_usd)) as daily,
            coalesce(c.monthly_usd, least(p.monthly_usd, o.monthly_usd)) as monthly, s.day, s.month,
            coalesce(o.max_usd < p.max_usd or o.daily_usd < p.daily_usd or o.monthly_usd < p.monthly_usd, false) as carried
     from pricing_settings p left join customer_limits c on c.user_id = $1
       left join lateral (
         select min(max_usd) as max_usd, min(daily_usd) as daily_usd, min(monthly_usd) as monthly_usd
         from customer_limits where user_id = ${samePerson("$1")}) o on c.user_id is null
       cross join lateral (
         select coalesce(sum(send_cents) filter (where coalesce(paid_at, created_at) > now() - interval '24 hours'), 0) as day, coalesce(sum(send_cents), 0) as month
         from transfers where user_id = ${samePerson("$1")} and created_at > now() - interval '31 days' and coalesce(paid_at, created_at) > now() - interval '30 days'
           and (status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') or $2::uuid is not null and id <> $2::uuid and ${OPEN})) s
     where p.id = 1`,
    [userId, withOpenExcept ?? null],
  );
  const r = rows[0];
  return { maxCents: cents(r.max), dailyCents: cents(r.daily), monthlyCents: cents(r.monthly), dayCents: Number(r.day), monthCents: Number(r.month), carried: r.carried };
}

// Null when the amount fits, otherwise the sentence the customer sees.
export function overLimit(l: Limits, sendCents: number) {
  if (sendCents > l.maxCents) return `The most you can send at once is ${dollars(l.maxCents)}.`;
  const day = { limit: l.dailyCents, left: l.dailyCents - l.dayCents, time: "24 hours" };
  const month = { limit: l.monthlyCents, left: l.monthlyCents - l.monthCents, time: "30 days" };
  const { limit, left, time } = month.left < day.left ? month : day;
  if (sendCents <= left) return null;
  return left > 0 ? `You can send ${dollars(left)} more for now. Your limit is ${dollars(limit)} in ${time}.` : `You reached your limit of ${dollars(limit)} in ${time}. Try again later.`;
}

export const leftCents = (l: Limits) => Math.max(0, Math.min(l.maxCents, l.dailyCents - l.dayCents, l.monthlyCents - l.monthCents));

export type CustomerLimits = { maxUsd: number | null; dailyUsd: number | null; monthlyUsd: number | null };

export async function setCustomerLimits(pool: Pool, userId: string, l: CustomerLimits, by: string) {
  const { rowCount } = await pool.query(
    `insert into customer_limits (user_id, max_usd, daily_usd, monthly_usd, updated_by) select id, $2, $3, $4, $5 from "user" where id = $1
     on conflict (user_id) do update set max_usd = $2, daily_usd = $3, monthly_usd = $4, updated_by = $5, updated_at = now()`,
    [userId, l.maxUsd, l.dailyUsd, l.monthlyUsd, by],
  );
  return rowCount === 1;
}
