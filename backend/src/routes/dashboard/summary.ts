import { Router } from "express";
import type { Deps } from "../../deps.ts";

export function summaryRoutes({ pool, access }: Deps) {
  const router = Router();

  router.get("/me", async (_req, res) => {
    const { rows } = await pool.query('select name from "user" where email = $1', [res.locals.admin]);
    res.json({ email: res.locals.admin, name: rows[0]?.name ?? null, access: !!access });
  });

  router.get("/summary", async (_req, res) => {
    const { rows } = await pool.query(`
      select
        count(*) filter (where status = 'PAID') as waiting,
        count(*) filter (where status = 'PAYOUT_PENDING') as sending,
        count(*) filter (where status = 'PAYOUT_FAILED') as refunding,
        count(*) filter (where status = 'DELIVERED' and created_at > now() - interval '30 days') as delivered,
        coalesce(sum(total_cents) filter (where status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') and created_at > now() - interval '30 days'), 0) as paid_cents,
        coalesce(sum(receive_gmd) filter (where status = 'DELIVERED' and created_at > now() - interval '30 days'), 0) as delivered_gmd,
        (select count(*) from "user") as customers,
        (select count(*) from blocked_users b join "user" u on u.id = b.user_id) as stopped,
        (select count(*) from customer_limits c join "user" u on u.id = c.user_id where coalesce(c.max_usd, c.daily_usd, c.monthly_usd) is not null) as own_limits,
        (select count(*) from kyc_submissions where status = 'pending') as ids,
        (select count(*) from disputes where status in ('needs_response', 'warning_needs_response')) as disputes
      from transfers
      where status in ('PAID', 'PAYOUT_PENDING', 'PAYOUT_FAILED') or created_at > now() - interval '30 days'`);
    res.json(Object.fromEntries(Object.entries(rows[0]).map(([k, v]) => [k, Number(v)])));
  });

  return router;
}
