import type { Pool } from "pg";

export type Transfer = {
  id: string; userId: string; status: string; sendCents: number; feeCents: number; totalCents: number;
  receiveGmd: number; rate: number; channel: string; phoneNumber: string | null; accountNumber: string | null; bankName: string | null;
  recipientName: string | null; stripePaymentIntentId: string | null; payoutId: string | null; payoutTries: number; clientKey?: string | null;
  live: boolean; createdAt: string; updatedAt: string;
};

export const toTransfer = (r: any): Transfer => ({
  id: r.id, userId: r.user_id, status: r.status, sendCents: Number(r.send_cents), feeCents: Number(r.fee_cents),
  totalCents: Number(r.total_cents), receiveGmd: Number(r.receive_gmd), rate: Number(r.rate), channel: r.channel,
  phoneNumber: r.phone_number, accountNumber: r.account_number, bankName: r.bank_name, recipientName: r.recipient_name,
  stripePaymentIntentId: r.stripe_payment_intent_id, payoutId: r.payout_id, payoutTries: r.payout_tries,
  live: r.live, createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(),
});

export const publicTransfer = (t: Transfer) => ({
  id: t.id, status: t.status, sendCents: t.sendCents, feeCents: t.feeCents, totalCents: t.totalCents,
  receiveGmd: t.receiveGmd, rate: t.rate, channel: t.channel, recipientName: t.recipientName, createdAt: t.createdAt,
});

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function findTransfer(pool: Pool, id: string) {
  if (!uuid.test(id)) return null;
  const { rows } = await pool.query("select * from transfers where id = $1", [id]);
  return rows[0] ? toTransfer(rows[0]) : null;
}

// Unpaid tries are left out.
export async function listTransfers(pool: Pool, userId: string) {
  const { rows } = await pool.query("select * from transfers where user_id = $1 and status not in ('CREATED', 'EXPIRED') order by created_at desc limit 50", [userId]);
  return rows.map(toTransfer).map((t) => ({ ...publicTransfer(t), phoneNumber: t.phoneNumber, accountNumber: t.accountNumber, bankName: t.bankName }));
}

export async function findByPaymentIntent(pool: Pool, paymentIntentId: string) {
  const { rows } = await pool.query("select * from transfers where stripe_payment_intent_id = $1", [paymentIntentId]);
  return rows[0] ? toTransfer(rows[0]) : null;
}

export async function findByPayoutId(pool: Pool, payoutId: string) {
  const { rows } = await pool.query("select * from transfers where payout_id = $1", [payoutId]);
  return rows[0] ? toTransfer(rows[0]) : null;
}

// Which statuses each one may follow, so a late answer can never undo a finished transfer.
const allowedFrom: Record<string, string[]> = {
  PAYOUT_PENDING: ["PAID", "PAYOUT_PENDING"],
  DELIVERED: ["PAID", "PAYOUT_PENDING"],
  PAYOUT_FAILED: ["PAID", "PAYOUT_PENDING", "DELIVERED", "PAYOUT_FAILED"], // Waychit can reverse a delivered payout
  REFUNDED: ["PAYOUT_FAILED"],
  EXPIRED: ["CREATED"],
};

// Returns false when the transfer had already moved on.
// A delivered one fails only when that same payout is reversed, never one an admin sent by hand.
export async function setStatus(pool: Pool, id: string, status: string, payoutId?: string) {
  const { rowCount } = await pool.query(
    "update transfers set status = $2, payout_id = coalesce($3, payout_id), updated_at = now() where id = $1 and status = any($4) and ($2 <> 'PAYOUT_FAILED' or status <> 'DELIVERED' or payout_id = $3)",
    [id, status, payoutId ?? null, allowedFrom[status]],
  );
  return rowCount === 1;
}

// One payer at a time: an admin cannot pay or refund while Waychit is still paying the same transfer.
// Disputed money is never sent on. The hold ends by itself after two minutes, longer than Stripe and Waychit can take together.
export async function holdTransfer(pool: Pool, id: string) {
  const { rowCount } = await pool.query(
    `update transfers set held_until = now() + interval '2 minutes' where id = $1 and status = 'PAID' and (held_until is null or held_until < now()) and not ${DISPUTED}`,
    [id],
  );
  return rowCount === 1;
}
export const DISPUTED = "exists (select 1 from disputes d where d.payment_intent_id = transfers.stripe_payment_intent_id and d.status not in ('won', 'warning_closed'))";
export const isDisputed = async (pool: Pool, id: string) => (await pool.query(`select 1 from transfers where id = $1 and ${DISPUTED}`, [id])).rowCount === 1;
export const releaseTransfer = (pool: Pool, id: string) => pool.query("update transfers set held_until = null where id = $1", [id]);

// Marks that an admin is paying this one themselves, or hands it back to be sent automatically.
export const setByHand = async (pool: Pool, id: string, on: boolean) =>
  (await pool.query("update transfers set by_hand_at = case when $2 then now() end, updated_at = now() where id = $1 and status = 'PAID'", [id, on])).rowCount === 1;
export const isByHand = async (pool: Pool, id: string) => !!(await pool.query("select 1 from transfers where id = $1 and by_hand_at is not null", [id])).rowCount;

// A receipt number can close one transfer, never two.
export async function markSentByHand(pool: Pool, id: string, reference: string) {
  try {
    const { rowCount } = await pool.query(
      "update transfers set status = 'DELIVERED', payout_id = $2, updated_at = now() where id = $1 and status = 'PAID' and payout_id is null",
      [id, `manual:${reference}`],
    );
    return rowCount === 1;
  } catch (e: any) {
    if (e.code === "23505") return false;
    throw e;
  }
}

// Also moves it to the back of the queue, so a stuck transfer never blocks the others.
export async function countPayoutTry(pool: Pool, id: string, error: string) {
  await pool.query("update transfers set payout_tries = payout_tries + 1, payout_error = left($2, 300), updated_at = now() where id = $1 and status = 'PAID'", [id, error]);
}

// Says why it waits, without using up a try. Returns false when that was already known.
export async function noteWaiting(pool: Pool, id: string, reason: string) {
  const { rowCount } = await pool.query("update transfers set payout_error = $2, updated_at = now() where id = $1 and status = 'PAID' and payout_error is distinct from $2", [id, reason]);
  return rowCount === 1;
}

export const CLAIMED_AT_ONCE = 50;
export async function claimStuck(pool: Pool, status: string, minutes: number, madeMinutes = 0) {
  // Taking a transfer also stamps it, so another run at the same moment skips it.
  const { rows } = await pool.query(
    `update transfers set updated_at = now() where id in (
       select id from transfers where status = $1 and updated_at < now() - make_interval(mins => $2) and created_at <= now() - make_interval(mins => $3)
         and by_hand_at is null
       order by updated_at limit ${CLAIMED_AT_ONCE} for update skip locked
     ) returning *`,
    [status, minutes, madeMinutes],
  );
  return rows.map(toTransfer);
}

export async function findByClientKey(pool: Pool, userId: string, clientKey: string) {
  const { rows } = await pool.query("select * from transfers where user_id = $1 and client_key = $2", [userId, clientKey]);
  return rows[0] ? toTransfer(rows[0]) : null;
}

// Returns null when this key already made a transfer.
export async function createTransfer(pool: Pool, t: Pick<Transfer, "id" | "userId" | "sendCents" | "feeCents" | "totalCents" | "receiveGmd" | "rate" | "channel" | "phoneNumber" | "accountNumber" | "bankName" | "recipientName" | "clientKey">) {
  const { rows } = await pool.query(
    `insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, account_number, recipient_name, client_key, bank_name)
     values ($1, $2, 'CREATED', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     on conflict (user_id, client_key) where client_key is not null do nothing
     returning *`,
    [t.id, t.userId, t.sendCents, t.feeCents, t.totalCents, t.receiveGmd, t.rate, t.channel, t.phoneNumber, t.accountNumber, t.recipientName, t.clientKey ?? null, t.bankName],
  );
  return rows[0] ? toTransfer(rows[0]) : null;
}

// False when the transfer was closed meanwhile.
export const attachPaymentIntent = async (pool: Pool, id: string, paymentIntentId: string) =>
  (await pool.query("update transfers set stripe_payment_intent_id = $2, updated_at = now() where id = $1 and status = 'CREATED'", [id, paymentIntentId])).rowCount === 1;

export const closeLost = (pool: Pool, paymentIntentId: string) => pool.query(
  "update transfers set status = 'REFUNDED', updated_at = now() where stripe_payment_intent_id = $1 and status in ('PAID', 'PAYOUT_FAILED') and (held_until is null or held_until < now())",
  [paymentIntentId],
);

// Returns only the ones that were not known yet.
export async function markRefundFailed(pool: Pool, paymentIntentIds: string[]) {
  if (!paymentIntentIds.length) return [];
  const { rows } = await pool.query("update transfers set refund_failed_at = now() where stripe_payment_intent_id = any($1) and status = 'REFUNDED' and refund_failed_at is null returning *", [paymentIntentIds]);
  return rows.map(toTransfer);
}

// Refunded in Stripe by hand, after the family was already paid. Returns only the ones that were not known yet.
export async function markRefundedAfter(pool: Pool, paymentIntentIds: string[]) {
  if (!paymentIntentIds.length) return [];
  const { rows } = await pool.query("update transfers set refunded_after_at = now() where stripe_payment_intent_id = any($1) and status in ('PAYOUT_PENDING', 'DELIVERED') and refunded_after_at is null returning *", [paymentIntentIds]);
  return rows.map(toTransfer);
}

// The only place a transfer becomes PAID. It only matches CREATED, so a repeated webhook gets nothing back.
export async function markPaid(pool: Pool, paymentIntentId: string, live: boolean) {
  const { rows } = await pool.query(
    "update transfers set status = 'PAID', live = $2, paid_at = now(), updated_at = now() where stripe_payment_intent_id = $1 and status = 'CREATED' returning *",
    [paymentIntentId, live],
  );
  return rows[0] ? toTransfer(rows[0]) : null;
}
