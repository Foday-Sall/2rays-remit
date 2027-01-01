import type { Pool, PoolClient } from "pg";
import { samePerson } from "./person.ts";

// Card tries of a closed account are kept for a day under a scrambled email, so coming back does not reset them.
const EMAIL_KEY = "encode(sha256(convert_to(lower(u.email) || '|cards', 'UTF8')), 'hex')";
const MOST_KEPT = 200;
export const keepCardTries = (db: PoolClient, userId: string) => db.query(
  `insert into code_sends (who, code) select ${EMAIL_KEY}, false from "user" u, generate_series(1, least(${MOST_KEPT},
     (select sum(greatest(card_tries, card_fails)) from transfers where user_id = $1 and status in ('CREATED', 'EXPIRED') and created_at > now() - interval '24 hours'))) where u.id = $1`,
  [userId],
);

// Null when the customer may pay, otherwise the sentence they see. Cards that led to a paid transfer are not counted.
export async function misuse(db: Pool | PoolClient, userId: string) {
  const { rows: [r] } = await db.query(
    `select p.refunds_per_day, p.card_tries_per_day, count(t.id) filter (where t.status in ('REFUNDED', 'PAYOUT_FAILED'))::int as refunds,
            coalesce(sum(greatest(t.card_tries, t.card_fails)) filter (where t.status in ('CREATED', 'EXPIRED')), 0)::int
              + (select count(*)::int from code_sends where who = (select ${EMAIL_KEY} from "user" u where u.id = $1) and sent_at > now() - interval '24 hours') as tries
     from pricing_settings p left join transfers t on t.user_id = ${samePerson("$1")} and t.created_at > now() - interval '24 hours'
     where p.id = 1 group by p.id`,
    [userId],
  );
  if (r.refunds >= r.refunds_per_day) return "Several of your transfers were sent back today. Check the wallet or account number, and try again tomorrow.";
  if (r.tries >= r.card_tries_per_day) return "Too many cards were tried today. Try again tomorrow, or write to info@2raysremit.com.";
  return null;
}

const UNPAID_PER_DAY = 50;
// Every start is saved, so without an end one person could fill the table.
export const tooManyUnpaid = async (pool: Pool, userId: string) => (await pool.query(
  `select 1 from transfers where user_id = $1 and status in ('CREATED', 'EXPIRED') and created_at > now() - interval '24 hours' offset ${UNPAID_PER_DAY - 1} limit 1`, [userId],
)).rowCount ? "You started many transfers today without paying. Try again tomorrow." : null;

// Gives back the transfer once this person has tried too many cards.
export async function countCardFail(pool: Pool, paymentIntentId: string): Promise<{ id: string } | null> {
  const { rows } = await pool.query("update transfers set card_fails = card_fails + 1 where stripe_payment_intent_id = $1 and status = 'CREATED' returning id, user_id", [paymentIntentId]);
  return rows[0] && (await misuse(pool, rows[0].user_id)) ? { id: rows[0].id } : null;
}

// What a person must look at first. An admin's "send it" holds until the customer is stopped again.
export async function needsApproval(pool: Pool, transferId: string): Promise<{ stopped: boolean; holdRisky: boolean }> {
  const { rows } = await pool.query(
    `select exists (select 1 from blocked_users b where b.user_id = ${samePerson("t.user_id")} and (t.approved_at is null or b.blocked_at > t.approved_at))
              or exists (select 1 from kyc_submissions k where k.user_id = t.user_id and k.status <> 'approved'
                         and (t.approved_at is null or greatest(k.reviewed_at, k.submitted_at) > t.approved_at)) as stopped,
            p.hold_risky and t.approved_at is null as hold_risky
     from transfers t, pricing_settings p where p.id = 1 and t.id = $1`,
    [transferId],
  );
  return { stopped: !!rows[0]?.stopped, holdRisky: !!rows[0]?.hold_risky };
}

export const approve = (pool: Pool, id: string) => pool.query("update transfers set approved_at = now() where id = $1 and status = 'PAID'", [id]);
