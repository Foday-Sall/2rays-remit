import { Router } from "express";
import type { Deps } from "../deps.ts";
import { PAYMENT_FILTERS, type PaymentFilter } from "../clients/stripe.ts";
import { BadRequest } from "../errors.ts";
import { logger } from "../services/logger.ts";

const fromStripe = <T>(work: Promise<T>) => work.catch((e) => {
  logger.error({ err: e }, "Stripe could not be read");
  throw new BadRequest("Stripe could not be asked right now. Try again shortly.");
});

// What Stripe knows, read with the server's own key. Mounted behind requireAdmin.
export const dashboardPayments = ({ pool, payments }: Deps) =>
  Router()
    .get("/", async (req, res) => {
      const filter = String(req.query.filter ?? "") as PaymentFilter;
      const page = await fromStripe(payments.list(Object.hasOwn(PAYMENT_FILTERS, filter) ? filter : "", String(req.query.after ?? "").slice(0, 500) || undefined));
      const { rows } = await pool.query(
        `select t.stripe_payment_intent_id as pi, t.id, t.status, u.email, p.first_name || ' ' || p.last_name as sender
         from transfers t left join "user" u on u.id = t.user_id left join user_profiles p on p.user_id = t.user_id
         where t.stripe_payment_intent_id = any($1)`,
        [page.payments.map((x) => x.paymentIntentId).filter(Boolean)],
      );
      const ours = new Map(rows.map(({ pi, ...t }) => [pi, t]));
      res.json({ ...page, payments: page.payments.map((x) => ({ ...x, transfer: ours.get(x.paymentIntentId) ?? null })) });
    })
    .get("/balance", async (_req, res) => void res.json(await fromStripe(payments.balance())))
    .get("/disputes", async (_req, res) => {
      const { rows } = await pool.query(
        `select d.id, d.amount_cents, d.currency, d.reason, d.status, d.due_by, d.created_at, t.id as transfer_id, t.status as transfer_status, t.user_id,
                u.email, p.first_name || ' ' || p.last_name as sender, b.user_id is not null as blocked
         from disputes d left join transfers t on t.stripe_payment_intent_id = d.payment_intent_id left join "user" u on u.id = t.user_id
           left join user_profiles p on p.user_id = t.user_id left join blocked_users b on b.user_id = t.user_id
         order by d.created_at desc limit 50`,
      );
      res.json(rows);
    });
