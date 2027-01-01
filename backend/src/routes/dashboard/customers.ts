import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { BadRequest } from "../../errors.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { after, like, PAGE, PEOPLE } from "../../repositories/adminSearch.ts";
import { setCustomerLimits } from "../../repositories/limits.ts";
import { currentPricing } from "../../repositories/pricing.ts";
import { parseBody } from "../../validation/parseBody.ts";
import { customerLimitsInput, reasonInput } from "../../validation/schemas.ts";

const ONLY: Record<string, string> = {
  ids: "exists (select 1 from kyc_submissions x where x.user_id = u.id and x.status = 'pending')",
  limits: "exists (select 1 from customer_limits x where x.user_id = u.id and coalesce(x.max_usd, x.daily_usd, x.monthly_usd) is not null)",
  stopped: "exists (select 1 from blocked_users x where x.user_id = u.id)",
};

export function customersRoutes({ pool, vault, tell = () => {} }: Deps) {
  const router = Router();

  router.get("/customers", async (req, res) => {
    const only = Object.hasOwn(ONLY, String(req.query.only)) ? ONLY[String(req.query.only)] : "true";
    const { rows } = await pool.query(
      // First the page of people, then the sums for only them.
      `select c.*, k.status as kyc, b.user_id is not null as blocked, t.*, l.max_usd, l.daily_usd, l.monthly_usd
       from (select u.id, u.email, p.first_name || ' ' || p.last_name as name
             from "user" u left join user_profiles p on p.user_id = u.id
             where ($1 = '%%' or u.id in (${PEOPLE})) and ${only}
               and ($2::text is null or u.email > (select email from "user" where id = $2))
             order by u.email limit ${PAGE}) c
         left join kyc_submissions k on k.user_id = c.id left join blocked_users b on b.user_id = c.id left join customer_limits l on l.user_id = c.id
         cross join lateral (
           select count(*) as transfers, max(created_at) as last_sent, coalesce(sum(total_cents) filter (where status <> 'REFUNDED'), 0) as paid_cents,
             coalesce(sum(send_cents) filter (where status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') and created_at > now() - interval '24 hours'), 0) as day_cents,
             coalesce(sum(send_cents) filter (where status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED') and created_at > now() - interval '30 days'), 0) as month_cents
           from transfers where user_id = c.id and status not in ('CREATED', 'EXPIRED')) t
       order by c.email`,
      [like(req.query.q), after(req.query.after)],
    );
    res.json(rows.map((r) => ({ ...r, idNeeded: !!vault })));
  });

  router.put("/customers/:userId/limits", async (req, res) => {
    const own = parseBody(customerLimitsInput, req.body ?? {});
    const { minUsd } = await currentPricing(pool);
    if ([own.maxUsd, own.dailyUsd, own.monthlyUsd].some((v) => v !== null && v < minUsd)) throw new BadRequest(`The smallest send is $${minUsd}, so a limit cannot be lower. To stop someone, block them.`);
    if (!(await setCustomerLimits(pool, req.params.userId, own, res.locals.admin))) return void res.status(404).json({ error: "Not found." });
    await audit(pool, res, "limits", req.params.userId, JSON.stringify(own));
    const limit = (usd: number | null) => (usd === null ? "same as everyone" : `$${usd}`);
    tell(`One customer's limits were changed by ${res.locals.admin}\nEach send: ${limit(own.maxUsd)}\n24 hours: ${limit(own.dailyUsd)}\n30 days: ${limit(own.monthlyUsd)}`);
    res.json({ ok: true });
  });

  router.post("/customers/:userId/:action", async (req, res) => {
    const { userId, action } = req.params;
    const reason = action === "block" && req.body?.reason ? parseBody(reasonInput, req.body).reason : null;
    if (!(await pool.query('select 1 from "user" where id = $1', [userId])).rowCount) return void res.status(404).json({ error: "Not found." });
    if (action === "block") await pool.query("insert into blocked_users (user_id, blocked_by, reason) values ($1, $2, $3) on conflict (user_id) do update set blocked_by = $2, reason = $3, blocked_at = now() where blocked_users.blocked_by = 'ban'", [userId, res.locals.admin, reason]);
    else if (action === "unblock") await pool.query("delete from blocked_users where user_id = $1", [userId]);
    else return void res.status(404).json({ error: "Not found." });
    await audit(pool, res, action, userId, reason ?? "");
    tell(`A customer ${action === "block" ? "was stopped from sending" : "may send again"}, changed by ${res.locals.admin}`);
    res.json({ ok: true });
  });

  return router;
}
