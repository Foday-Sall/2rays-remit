import type { Pool } from "pg";
import { keepCardTries } from "./misuse.ts";

// Money that moved. The law requires these records to be kept.
const MONEY_MOVED = "status in ('DELIVERED', 'REFUNDED')";

// Null when the account was closed, otherwise the sentence the customer sees.
export async function closeAccount(pool: Pool, userId: string, closeUnpaid: (paymentIntentId: string) => Promise<string>) {
  const started = await pool.query("select stripe_payment_intent_id as pi from transfers where user_id = $1 and status = 'CREATED' and stripe_payment_intent_id is not null", [userId]);
  // Cancelled first, so nobody can be charged once the account is gone.
  for (const { pi } of started.rows) {
    if ((await closeUnpaid(pi)) !== "canceled") return "A payment is still being finished. Try again in a few minutes.";
  }
  const db = await pool.connect();
  try {
    await db.query("begin");
    // A payment cannot start while this runs.
    await db.query("select 1 from user_profiles where user_id = $1 for update", [userId]);
    // Also a payment that started while the others were being cancelled.
    const owed = await db.query(
      `select 1 from transfers where user_id = $1 and (status in ('PAID', 'PAYOUT_PENDING', 'PAYOUT_FAILED')
         or status = 'CREATED' and (stripe_payment_intent_id is null and paying_since > now() - interval '1 minute'
           or stripe_payment_intent_id is not null and stripe_payment_intent_id <> all($2))) limit 1`,
      [userId, started.rows.map((r) => r.pi)],
    );
    if (owed.rowCount) {
      await db.query("rollback");
      return "A transfer is still on its way. You can close your account once it is finished.";
    }
    await keepCardTries(db, userId);
    await db.query(`delete from transfers where user_id = $1 and not ${MONEY_MOVED}`, [userId]);
    // A limit an admin lowered stays, or a new account would undo it.
    await db.query(
      `delete from customer_limits c using pricing_settings p where p.id = 1 and c.user_id = $1
         and not coalesce(c.max_usd < p.max_usd or c.daily_usd < p.daily_usd or c.monthly_usd < p.monthly_usd, false)`,
      [userId],
    );
    // The name stays only with those records, or with a block or a lowered limit.
    await db.query(
      "delete from user_profiles where user_id = $1 and not exists (select 1 from transfers where user_id = $1) and not exists (select 1 from blocked_users where user_id = $1) and not exists (select 1 from customer_limits where user_id = $1)",
      [userId],
    );
    for (const table of ["kyc_submissions", "user_pins", "pin_codes", "user_devices", "device_locks", "sign_ins"]) {
      await db.query(`delete from ${table} where user_id = $1`, [userId]);
    }
    await db.query(`delete from "verification" v using "user" u where u.id = $1 and position(u.email in v.identifier) > 0`, [userId]);
    await db.query(`delete from "session" where "userId" = $1`, [userId]);
    await db.query(`delete from "account" where "userId" = $1`, [userId]);
    await db.query(`delete from "user" where id = $1`, [userId]);
    await db.query("commit");
    return null;
  } catch (e) {
    await db.query("rollback").catch(() => {});
    throw e;
  } finally {
    db.release();
  }
}
