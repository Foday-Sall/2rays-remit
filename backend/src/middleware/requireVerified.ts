import type { RequestHandler } from "express";
import type { Deps } from "../deps.ts";

// Stops a send from a blocked account, or from one whose ID has not been approved.
// The ID check is on only when there is a key to protect the photos with.
export const requireVerified = ({ pool, vault }: Pick<Deps, "pool" | "vault">): RequestHandler => async (_req, res, next) => {
  const { rows } = await pool.query(
    "select exists (select 1 from blocked_users where user_id = $1) as blocked, (select status from kyc_submissions where user_id = $1) as kyc",
    [res.locals.userId],
  );
  if (rows[0].blocked) return void res.status(403).json({ error: "Sending is paused on this account. Write to info@2raysremit.com.", code: "BLOCKED" });
  if (vault && rows[0].kyc !== "approved") return void res.status(403).json({ error: "Verify your identity before you send.", code: "KYC_REQUIRED" });
  next();
};
