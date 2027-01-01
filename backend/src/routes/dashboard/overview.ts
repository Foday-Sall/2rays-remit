import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { minutes, numbers, SENT } from "../../repositories/adminStats.ts";

export function overviewRoutes({ pool }: Deps) {
  const router = Router();

  router.get("/overview", async (req, res) => {
    const off = minutes(req.query.offset);
    const local = (column: string) => `(${column} at time zone 'UTC' - make_interval(mins => $1))::date`;
    const [days, wallets, statuses, latest] = await Promise.all([
      pool.query(
        `with t as (select ${local("created_at")} as day, count(*) as transfers, sum(send_cents) as cents from transfers
                    where created_at > now() - interval '31 days' and ${SENT} group by 1),
              c as (select ${local("created_at")} as day, count(*) as customers from user_profiles where created_at > now() - interval '31 days' group by 1)
         select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(t.transfers, 0) as transfers, coalesce(t.cents, 0) as cents, coalesce(c.customers, 0) as customers
         from (select ${local("now()")} - g as day from generate_series(0, 29) g) d left join t using (day) left join c using (day) order by d.day`,
        [off],
      ),
      pool.query(`select channel, sum(send_cents) as cents from transfers where created_at > now() - interval '30 days' and ${SENT} group by 1 order by 2 desc`),
      pool.query(`select status, count(*) as transfers from transfers where created_at > now() - interval '30 days' and status not in ('CREATED', 'EXPIRED') group by 1`),
      pool.query(
        `select t.id, t.user_id, t.status, t.send_cents, t.channel, t.bank_name, coalesce(t.recipient_name, t.phone_number, t.account_number) as recipient, p.first_name || ' ' || p.last_name as sender
         from transfers t left join user_profiles p on p.user_id = t.user_id
         where t.status not in ('CREATED', 'EXPIRED') order by t.created_at desc limit 5`,
      ),
    ]);
    res.json({ days: numbers(days.rows, "transfers", "cents", "customers"), wallets: numbers(wallets.rows, "cents"), statuses: numbers(statuses.rows, "transfers"), latest: numbers(latest.rows, "send_cents") });
  });

  return router;
}
