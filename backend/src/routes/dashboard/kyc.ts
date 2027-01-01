import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { BadRequest } from "../../errors.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { after, PAGE } from "../../repositories/adminSearch.ts";
import { kycMessages } from "../../services/messages/emails.ts";
import { imageType } from "../../services/security/vault.ts";
import { parseBody } from "../../validation/parseBody.ts";
import { approveIdInput, reasonInput } from "../../validation/schemas.ts";

export function kycRoutes({ pool, vault, notify = () => {} }: Deps) {
  const router = Router();

  router.get("/kyc", async (req, res) => {
    const status = ["pending", "approved", "rejected"].includes(String(req.query.status)) ? String(req.query.status) : "pending";
    const [way, next] = status === "pending" ? ["asc", ">"] : ["desc", "<"];
    const { rows } = await pool.query(
      `select k.user_id, k.doc_type, k.status, k.reason, k.submitted_at, k.reviewed_at, k.reviewed_by, u.email, p.first_name, p.last_name,
              to_char(p.birth_date, 'YYYY-MM-DD') as birth_date
       from kyc_submissions k left join "user" u on u.id = k.user_id left join user_profiles p on p.user_id = k.user_id
       where k.status = $1 and ($2::text is null or (k.submitted_at, k.user_id) ${next} (select submitted_at, user_id from kyc_submissions where user_id = $2))
       order by k.submitted_at ${way}, k.user_id ${way} limit ${PAGE}`,
      [status, after(req.query.after)],
    );
    res.json(rows);
  });

  router.get("/kyc/:userId/:which", async (req, res) => {
    const column = req.params.which === "id" ? "id_image" : req.params.which === "selfie" ? "selfie" : null;
    if (!vault || !column) return void res.status(404).json({ error: "Not found." });
    const { rows } = await pool.query(`select ${column} as sealed from kyc_submissions where user_id = $1`, [req.params.userId]);
    if (!rows[0]) return void res.status(404).json({ error: "Not found." });
    const image = vault.open(rows[0].sealed, `${req.params.userId}:${req.params.which}`);
    await audit(pool, res, "view-id", req.params.userId, req.params.which);
    res.set("Content-Type", imageType(image) ?? "application/octet-stream").send(image);
  });

  router.post("/kyc/:userId/:decision", async (req, res) => {
    const { userId, decision } = req.params;
    if (decision !== "approve" && decision !== "reject") return void res.status(404).json({ error: "Not found." });
    const reason = decision === "reject" ? parseBody(reasonInput, req.body ?? {}).reason : null;
    // Photos can be sent again while the page is open, and those were not looked at.
    const seen = reason === null ? parseBody(approveIdInput, req.body ?? {}).submittedAt : null;
    const { rowCount } = await pool.query(
      `update kyc_submissions set status = $2, reason = $3, reviewed_at = now(), reviewed_by = $4
       where user_id = $1 and status <> 'rejected' and ($5::timestamptz is null or date_trunc('milliseconds', submitted_at) = $5)`,
      [userId, decision === "approve" ? "approved" : "rejected", reason, res.locals.admin, seen],
    );
    if (!rowCount) throw new BadRequest("This ID changed or is no longer waiting. Open the page again.");
    await audit(pool, res, `id-${decision}`, userId, reason ?? "");
    notify(userId, reason === null ? kycMessages.approved() : kycMessages.rejected(reason));
    res.json({ ok: true });
  });

  return router;
}
