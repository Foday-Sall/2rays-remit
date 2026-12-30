import type { Pool } from "pg";
import type { Dispute, Payments } from "../../clients/stripe.ts";
import { describe, usd } from "../telegram/send.ts";
import { closeLost, findByPaymentIntent } from "../../repositories/transfers.ts";

const ENDED: Record<string, string> = { won: "You won the dispute, the money stays with you", lost: "You lost the dispute, the bank kept the money", warning_closed: "The bank's question was closed, nothing was taken" };

// A dispute is a customer telling their bank they did not make the payment.
export function disputeService(pool: Pool, payments: Payments, tell: (text: string) => void = () => {}) {
  async function save(d: Dispute) {
    // Saved and blocked together, so a crash in between can never leave the account open.
    const { rows } = await pool.query(
      `with made as (
         insert into disputes (id, payment_intent_id, amount_cents, currency, reason, status, due_by, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (id) do nothing returning 1
       ), stopped as (
         insert into blocked_users (user_id, blocked_by)
         select t.user_id, 'dispute' from transfers t, pricing_settings p
         where p.id = 1 and p.block_on_dispute and t.stripe_payment_intent_id = $2 and $6 not in ('won', 'warning_closed') and exists (select 1 from made)
         on conflict do nothing returning 1
       ) select (select count(*) from made)::int as made, (select count(*) from stopped)::int as stopped`,
      [d.id, d.paymentIntentId, d.amountCents, d.currency, d.reason.slice(0, 60), d.status.slice(0, 40), d.dueBy, d.createdAt],
    );
    if (d.status === "lost" && d.paymentIntentId) await closeLost(pool, d.paymentIntentId);
    const isNew = rows[0].made === 1;
    const changed = !isNew && (await pool.query(
      "update disputes set status = $2, reason = $3, due_by = $4, amount_cents = $5, updated_at = now() where id = $1 and status <> $2",
      [d.id, d.status.slice(0, 40), d.reason.slice(0, 60), d.dueBy, d.amountCents],
    )).rowCount === 1;
    const news = isNew && !ENDED[d.status] ? `DISPUTE: a customer told their bank they did not make this payment (${usd(d.amountCents)})` : isNew || changed ? ENDED[d.status] : null;
    if (!news) return;
    const t = d.paymentIntentId ? await findByPaymentIntent(pool, d.paymentIntentId) : null;
    tell([news, t && describe(t), rows[0].stopped ? "They can no longer send." : null, d.dueBy && !ENDED[d.status] ? `Reply in Stripe before ${d.dueBy.slice(0, 10)}` : null].filter(Boolean).join("\n"));
  }

  return {
    // The notice is only a hint: Stripe is asked again, so an old notice cannot undo a newer one.
    check: async (id: string) => save(await payments.dispute(id)),
    // Once an hour, in case a notice never came.
    async sync() {
      for (const d of await payments.recentDisputes()) await save(d);
    },
  };
}
export type DisputeService = ReturnType<typeof disputeService>;
