import { Router } from "express";
import type { Deps } from "../deps.ts";
import { limitsOf } from "../repositories/limits.ts";

// Money counts as sent once it is paid and not given back.
const SENT = "status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED')";
const numbers = (rows: any[], ...keys: string[]) => rows.map((r) => ({ ...r, ...Object.fromEntries(keys.map((k) => [k, Number(r[k])])) }));

// The graphs, and everything about one customer. Mounted under /admin/api, so only admins reach it.
export function dashboardInsights({ pool, vault }: Deps) {
  const router = Router();
  // Days are the admin's own days: the browser says how many minutes it is behind UTC.
  const minutes = (v: unknown) => Math.max(-840, Math.min(840, Math.trunc(Number(v)) || 0));

  router.get("/overview", async (req, res) => {
    const off = minutes(req.query.offset);
    const local = (column: string) => `(${column} at time zone 'UTC' - make_interval(mins => $1))::date`;
    const [days, wallets, latest] = await Promise.all([
      pool.query(
        `with t as (select ${local("created_at")} as day, count(*) as transfers, sum(send_cents) as cents from transfers
                    where created_at > now() - interval '31 days' and ${SENT} group by 1),
              c as (select ${local("created_at")} as day, count(*) as customers from user_profiles where created_at > now() - interval '31 days' group by 1)
         select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(t.transfers, 0) as transfers, coalesce(t.cents, 0) as cents, coalesce(c.customers, 0) as customers
         from (select ${local("now()")} - g as day from generate_series(0, 29) g) d left join t using (day) left join c using (day) order by d.day`,
        [off],
      ),
      pool.query(`select channel, sum(send_cents) as cents from transfers where created_at > now() - interval '30 days' and ${SENT} group by 1 order by 2 desc`),
      pool.query(
        `select t.id, t.user_id, t.status, t.send_cents, t.channel, t.bank_name, coalesce(t.recipient_name, t.phone_number, t.account_number) as recipient, p.first_name || ' ' || p.last_name as sender
         from transfers t left join user_profiles p on p.user_id = t.user_id
         where t.status not in ('CREATED', 'EXPIRED') order by t.created_at desc limit 5`,
      ),
    ]);
    res.json({ days: numbers(days.rows, "transfers", "cents", "customers"), wallets: numbers(wallets.rows, "cents"), latest: numbers(latest.rows, "send_cents") });
  });

  router.get("/customers/:userId", async (req, res) => {
    const id = req.params.userId, off = minutes(req.query.offset);
    const { rows: [person] } = await pool.query(
      `select u.id, u.email, p.first_name || ' ' || p.last_name as name, p.created_at as joined, k.status as kyc, k.submitted_at, k.reviewed_at,
              b.user_id is not null as blocked, b.reason as blocked_reason, b.blocked_by, b.blocked_at, l.max_usd, l.daily_usd, l.monthly_usd
       from "user" u left join user_profiles p on p.user_id = u.id left join kyc_submissions k on k.user_id = u.id
         left join blocked_users b on b.user_id = u.id left join customer_limits l on l.user_id = u.id
       where u.id = $1`,
      [id],
    );
    if (!person) return void res.status(404).json({ error: "Not found." });
    const [limits, totals, months, recipients, transfers, changes, disputes] = await Promise.all([
      limitsOf(pool, id),
      pool.query(`select count(*) as transfers, coalesce(sum(send_cents), 0) as cents from transfers where user_id = $1 and ${SENT}`, [id]),
      pool.query(
        `with now_ as (select date_trunc('month', now() at time zone 'UTC' - make_interval(mins => $2)) as m),
              t as (select date_trunc('month', created_at at time zone 'UTC' - make_interval(mins => $2)) as m, sum(send_cents) as cents
                    from transfers where user_id = $1 and created_at > now() - interval '13 months' and ${SENT} group by 1)
         select to_char(d.m, 'YYYY-MM') as month, coalesce(t.cents, 0) as cents
         from (select m - make_interval(months => g) as m from now_, generate_series(0, 11) g) d left join t using (m) order by d.m`,
        [id, off],
      ),
      pool.query(
        `select max(recipient_name) as name, channel, max(bank_name) as bank_name, coalesce(phone_number, account_number) as number, count(*) as transfers, sum(send_cents) as cents
         from transfers where user_id = $1 and created_at > now() - interval '1 year' and ${SENT} group by channel, coalesce(phone_number, account_number) order by cents desc limit 5`,
        [id],
      ),
      pool.query(
        `select id, status, send_cents, channel, bank_name, coalesce(recipient_name, phone_number, account_number) as recipient, created_at
         from transfers where user_id = $1 order by created_at desc limit 50`,
        [id],
      ),
      pool.query("select action, detail, admin_email, created_at from admin_audit where target = $1 and action <> 'view-id' order by id desc limit 50", [id]),
      pool.query("select d.id, d.status, d.amount_cents, d.reason, d.created_at from disputes d join transfers t on t.stripe_payment_intent_id = d.payment_intent_id where t.user_id = $1 order by d.created_at desc limit 20", [id]),
    ]);
    res.json({
      ...person, limits, idNeeded: !!vault, ...numbers(totals.rows, "transfers", "cents")[0], months: numbers(months.rows, "cents"), recipients: numbers(recipients.rows, "cents", "transfers"),
      history: { transfers: numbers(transfers.rows, "send_cents"), changes: changes.rows, disputes: numbers(disputes.rows, "amount_cents") },
    });
  });

  return router;
}
