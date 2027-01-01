import type { Pool } from "pg";
import { BadRequest } from "../errors.ts";
import { limitsOf, OPEN, overLimit } from "./limits.ts";
import { misuse } from "./misuse.ts";
import { samePerson } from "./person.ts";
import { setStatus, type Transfer } from "./transfers.ts";

// Two payments started at the same moment wait for each other here, so together they cannot pass a limit.
// Returns the open payments in the way, or null when this one may start.
async function tryReserve(pool: Pool, t: Transfer): Promise<{ id: string; stripe_payment_intent_id: string | null }[] | null> {
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query(`select 1 from user_profiles where user_id = ${samePerson("$1")} order by user_id for update`, [t.userId]);
    const over = (await misuse(db, t.userId)) ?? overLimit(await limitsOf(db, t.userId), t.sendCents);
    if (over) throw new BadRequest(over);
    let inTheWay = null;
    if (overLimit(await limitsOf(db, t.userId, t.id), t.sendCents)) {
      inTheWay = (await db.query(`select id, stripe_payment_intent_id from transfers where user_id = ${samePerson("$1")} and id <> $2 and ${OPEN}`, [t.userId, t.id])).rows;
    } else {
      // The account may have been closed a moment ago, and a card must never be charged for a transfer that is gone.
      const { rowCount } = await db.query("update transfers set paying_since = now(), card_tries = card_tries + 1 where id = $1 and status = 'CREATED'", [t.id]);
      if (!rowCount) throw new BadRequest("This transfer is closed. Start again.");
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
  if (!inTheWay) return;
  for (const other of inTheWay) {
    if (other.stripe_payment_intent_id && (await closeUnpaid(other.stripe_payment_intent_id)) === "canceled") await setStatus(pool, other.id, "EXPIRED");
  }
  if (await tryReserve(pool, t)) throw new BadRequest("Your last payment is still being finished. Try again in a minute.");
}
