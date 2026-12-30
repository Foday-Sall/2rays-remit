import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { afterMatching, PAGE } from "../../repositories/adminSearch.ts";

export function activityRoutes({ pool }: Deps) {
  const router = Router();

  router.get("/audit", async (req, res) => {
    const { rows } = await pool.query(
      `select a.id, a.admin_email, a.action, a.target, a.detail, a.created_at, coalesce(p.first_name || ' ' || p.last_name, u.email) as name
       from admin_audit a left join "user" u on u.id = a.target left join user_profiles p on p.user_id = u.id
       where $1::bigint is null or a.id < $1 order by a.id desc limit ${PAGE}`,
      [afterMatching(req.query.after, /^\d{1,18}$/)],
    );
    res.json(rows);
  });

  return router;
}
