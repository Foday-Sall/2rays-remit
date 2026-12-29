import express, { Router } from "express";
import type { Deps } from "../deps.ts";
import { BadRequest } from "../errors.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { imageType } from "../services/vault.ts";
import { parseBody } from "../validation/parseBody.ts";
import { kycInput } from "../validation/schemas.ts";

const MAX_BYTES = 4 * 1024 * 1024; // each photo

function photo(base64: string, what: string) {
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > MAX_BYTES) throw new BadRequest(`The ${what} is too large. Take it again.`);
  if (!imageType(bytes)) throw new BadRequest(`The ${what} must be a photo (JPEG or PNG).`);
  return bytes;
}

// The customer's side of the ID check. Mounted before the app-wide body reader, because photos are big.
export function kycRoutes(deps: Deps) {
  const { pool, vault, tell = () => {} } = deps;
  const limiter = (deps.limiter ?? makeUserLimiter)();
  return Router()
    .use("/kyc", requireSignIn({ getUser: deps.getUser }))
    .get("/kyc", async (_req, res) => {
      if (!vault) return void res.json({ status: "off" });
      const { rows } = await pool.query("select status, reason from kyc_submissions where user_id = $1", [res.locals.userId]);
      res.json(rows[0] ? { status: rows[0].status, reason: rows[0].reason } : { status: "none" });
    })
    .post("/kyc", limiter, express.json({ limit: "12mb" }), async (req, res) => {
      if (!vault) return void res.status(404).json({ error: "Not found." });
      const userId = res.locals.userId as string;
      const { rows: who } = await pool.query("select first_name, last_name from user_profiles where user_id = $1", [userId]);
      if (!who[0]) return void res.status(403).json({ error: "Add your legal name and date of birth first." });
      const b = parseBody(kycInput, req.body ?? {});
      const id = vault.seal(photo(b.idImage, "ID photo"), `${userId}:id`);
      const selfie = vault.seal(photo(b.selfie, "selfie"), `${userId}:selfie`);
      // Only a rejected check may be sent again, so an approved ID cannot be swapped for another.
      const { rowCount } = await pool.query(
        `insert into kyc_submissions (user_id, doc_type, id_image, selfie) values ($1, $2, $3, $4)
         on conflict (user_id) do update set doc_type = $2, id_image = $3, selfie = $4, status = 'pending', reason = null,
           submitted_at = now(), reviewed_at = null, reviewed_by = null
         where kyc_submissions.status = 'rejected'`,
        [userId, b.docType, id, selfie],
      );
      if (!rowCount) throw new BadRequest("Your ID was already sent.");
      tell(`ID to review from ${who[0].first_name} ${who[0].last_name}. Open the admin dashboard.`);
      res.status(201).json({ status: "pending" });
    });
}
