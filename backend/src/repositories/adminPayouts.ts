import type { Pool, PoolClient } from "pg";
import type { z } from "zod";
import { BadRequest } from "../errors.ts";
import type { payoutInput } from "../validation/schemas.ts";
import { PAGE } from "./adminSearch.ts";
import { CLAIMED_AT_ONCE } from "./transfers.ts";

export type AdminPayout = { id: string; channel: string; phone_number: string | null; account_number: string | null; recipient_name: string | null; amount_gmd: string; status: string; payout_id: string | null };

export const listPayouts = async (pool: Pool) => (await pool.query(`select * from admin_payouts order by created_at desc limit ${PAGE}`)).rows;

// Gives back the row already saved under this id, if there is one.
// One at a time, so payouts sent together cannot pass the 24 hour total.
export async function savePayout(pool: Pool, b: z.infer<typeof payoutInput>, admin: string): Promise<AdminPayout> {
  const name = /\p{L}/u.test(b.recipientName ?? "") ? b.recipientName! : null;
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select pg_advisory_xact_lock(hashtext('hand_payouts'))");
    const saved = () => db.query("select * from admin_payouts where id = $1", [b.id]);
    let { rows } = await saved();
    if (!rows[0]) {
      await underDailyTotal(db, b.amountGmd);
      await db.query(
        `insert into admin_payouts (id, channel, phone_number, account_number, recipient_name, amount_gmd, note, status, created_by, paid_by, received_cents, sender_name, payment_ref, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, 'sending', $8, $9, $10, $11, $12, 'epoch') on conflict (id) do nothing`,
        [b.id, b.channel, b.phoneNumber ?? null, b.accountNumber ?? null, name, b.amountGmd, b.note || null, admin,
          ...(b.paidBy ? [b.paidBy, Math.round(b.receivedUsd! * 100), b.senderName, b.paymentRef || null] : [null, null, null, null])],
      );
      ({ rows } = await saved());
    }
    await db.query("commit");
    return rows[0];
  } catch (e: any) {
    await db.query("rollback").catch(() => {});
    if (e.code === "23505") throw new BadRequest("That confirmation number was already used for another payout.");
    throw e;
  } finally {
    db.release();
  }
}

// A payout still on its way counts too.
async function underDailyTotal(db: PoolClient, amountGmd: number) {
  const { rows: [r] } = await db.query(
    `select daily_payout_gmd as limit, (select coalesce(sum(amount_gmd), 0) from admin_payouts
       where status not in ('failed', 'reversed') and created_at > now() - interval '24 hours') as paid
     from pricing_settings where id = 1`,
  );
  const left = Number(r.limit) - Number(r.paid);
  if (amountGmd > left) throw new BadRequest(`Payouts by hand can total D ${Number(r.limit).toLocaleString("en-US")} in 24 hours. D ${Math.max(0, left).toLocaleString("en-US")} is left.`);
}

// One request sends it, and the time stamp keeps the retry job away meanwhile. False when it is being sent already, or is over.
export const claimPayout = async (pool: Pool, id: string) => (await pool.query(
  "update admin_payouts set status = 'sending', updated_at = now() where id = $1 and status not in ('succeeded', 'failed', 'reversed') and (status <> 'sending' or updated_at < now() - interval '1 minute')", [id],
)).rowCount === 1;

export async function finishPayout(pool: Pool, id: string, r: { status: string; payoutId: string | null; error: string | null }) {
  const { rows } = await pool.query(
    "update admin_payouts set status = $2, payout_id = coalesce($3, payout_id), error = $4, updated_at = now() where id = $1 returning *",
    [id, r.status.slice(0, 20), r.payoutId, r.error],
  );
  return rows[0];
}

// "claimed" is set by the job: if the payout changed meanwhile, its answer is old and nothing is saved.
export async function changePayout(pool: Pool, id: string, made: { status: string; id: string | null }, error: string | null, claimed: string | null = null): Promise<AdminPayout | undefined> {
  const { rows } = await pool.query(
    `update admin_payouts set status = $2, payout_id = coalesce($3, payout_id), error = $4, updated_at = now()
     where id = $1 and status <> $2 and ($5::text is null or updated_at::text = $5) returning *`,
    [id, made.status.slice(0, 20), made.id, error, claimed],
  );
  return rows[0];
}

export async function claimOpenPayouts(pool: Pool): Promise<{ id: string; payout_id: string | null; claimed: string; old: boolean }[]> {
  const { rows } = await pool.query(
    `update admin_payouts set updated_at = now() where id in (
       select id from admin_payouts where status not in ('succeeded', 'failed', 'reversed')
         and updated_at < now() - interval '2 minutes' and created_at > now() - interval '7 days'
       order by updated_at limit ${CLAIMED_AT_ONCE} for update skip locked
     ) returning id, payout_id, updated_at::text as claimed, created_at < now() - interval '10 minutes' as old`,
  );
  return rows;
}

export const findIdByPayoutId = async (pool: Pool, payoutId: string): Promise<string | undefined> =>
  (await pool.query("select id from admin_payouts where payout_id = $1", [payoutId])).rows[0]?.id;
