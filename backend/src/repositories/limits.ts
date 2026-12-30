import type { Pool, PoolClient } from "pg";
import { BadRequest } from "../errors.ts";
import { setStatus, type Transfer } from "./transfers.ts";

// "A day" is the last 24 hours and "a month" the last 30 days, so it is the same in every time zone.
export type Limits = { maxCents: number; dailyCents: number; monthlyCents: number; dayCents: number; monthCents: number };

const cents = (usd: unknown) => Math.round(Number(usd) * 100);
const dollars = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

// Someone may be typing in a card for these right now. Without a Stripe payment after a minute, it never started.
const OPEN = "status = 'CREATED' and (stripe_payment_intent_id is not null and paying_since is not null or paying_since > now() - interval '1 minute')";

// A customer's own limits where an admin set them, everyone's where not, and what they sent so far.
export async function limitsOf(db: Pool | PoolClient, userId: string, withOpenExcept?: string): Promise<Limits> {
  const { rows } = await db.query(
    `select coalesce(c.max_usd, p.max_usd) as max, coalesce(c.daily_usd, p.daily_usd) as daily, coalesce(c.monthly_usd, p.monthly_usd) as monthly, s.day, s.month
     from pricing_settings p left join customer_limits c on c.user_id = $1
       cross join lateral (
         select coalesce(sum(send_cents) filter (where created_at > now() - interval '24 hours'), 0) as day, coalesce(sum(send_cents), 0) as month
         from transfers where user_id = $1 and created_at > now() - interval '30 days'
           and (status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') or $2::uuid is not null and id <> $2::uuid and ${OPEN})) s
     where p.id = 1`,
    [userId, withOpenExcept ?? null],
  );
  const r = rows[0];
  return { maxCents: cents(r.max), dailyCents: cents(r.daily), monthlyCents: cents(r.monthly), dayCents: Number(r.day), monthCents: Number(r.month) };
}

// Null when the amount fits, otherwise the sentence the customer sees.
export function overLimit(l: Limits, sendCents: number) {
  if (sendCents > l.maxCents) return `The most you can send at once is ${dollars(l.maxCents)}.`;
  const day = { limit: l.dailyCents, left: l.dailyCents - l.dayCents, time: "24 hours" };
  const month = { limit: l.monthlyCents, left: l.monthlyCents - l.monthCents, time: "30 days" };
  const { limit, left, time } = month.left < day.left ? month : day; // the tighter of the two
  if (sendCents <= left) return null;
  return left > 0 ? `You can send ${dollars(left)} more for now. Your limit is ${dollars(limit)} in ${time}.` : `You reached your limit of ${dollars(limit)} in ${time}. Try again later.`;
}

export const leftCents = (l: Limits) => Math.max(0, Math.min(l.maxCents, l.dailyCents - l.dayCents, l.monthlyCents - l.monthCents));

// The last check before a card can be charged. Two payments started at the same moment wait for each other here,
// so opening several and paying them together cannot get past a limit. Returns the open payments in the way, if any.
async function tryReserve(pool: Pool, t: Transfer): Promise<{ id: string; stripe_payment_intent_id: string | null }[]> {
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select 1 from user_profiles where user_id = $1 for update", [t.userId]);
    const over = overLimit(await limitsOf(db, t.userId), t.sendCents);
    if (over) throw new BadRequest(over);
    let inTheWay = [];
    if (overLimit(await limitsOf(db, t.userId, t.id), t.sendCents)) {
      inTheWay = (await db.query(`select id, stripe_payment_intent_id from transfers where user_id = $1 and id <> $2 and ${OPEN}`, [t.userId, t.id])).rows;
    } else {
      await db.query("update transfers set paying_since = now() where id = $1", [t.id]);
    }
    await db.query("commit");
    return inTheWay;
  } catch (e) {
    await db.query("rollback").catch(() => {});
    throw e;
  } finally {
    db.release();
  }
}

// An earlier payment the customer walked away from is closed, so it does not use up their limit.
export async function reserve(pool: Pool, t: Transfer, closeUnpaid: (paymentIntentId: string) => Promise<string>) {
  const inTheWay = await tryReserve(pool, t);
  if (!inTheWay.length) return;
  for (const other of inTheWay) {
    if (other.stripe_payment_intent_id && (await closeUnpaid(other.stripe_payment_intent_id)) === "canceled") await setStatus(pool, other.id, "EXPIRED");
  }
  if ((await tryReserve(pool, t)).length) throw new BadRequest("Your last payment is still being finished. Try again in a minute.");
}

export type CustomerLimits = { maxUsd: number | null; dailyUsd: number | null; monthlyUsd: number | null };

// Returns false when there is no such customer.
export async function setCustomerLimits(pool: Pool, userId: string, l: CustomerLimits, by: string) {
  const { rowCount } = await pool.query(
    `insert into customer_limits (user_id, max_usd, daily_usd, monthly_usd, updated_by) select id, $2, $3, $4, $5 from "user" where id = $1
     on conflict (user_id) do update set max_usd = $2, daily_usd = $3, monthly_usd = $4, updated_by = $5, updated_at = now()`,
    [userId, l.maxUsd, l.dailyUsd, l.monthlyUsd, by],
  );
  return rowCount === 1;
}

// The other settings an admin can change. Kept apart from the prices, which anyone may read.
export async function currentRules(pool: Pool) {
  const { rows } = await pool.query("select daily_usd, monthly_usd, max_payout_gmd, block_on_dispute from pricing_settings where id = 1");
  const r = rows[0];
  return { dailyUsd: Number(r.daily_usd), monthlyUsd: Number(r.monthly_usd), maxPayoutGmd: Number(r.max_payout_gmd), blockOnDispute: r.block_on_dispute as boolean };
}
