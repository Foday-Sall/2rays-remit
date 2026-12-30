import { Router } from "express";
import type { Deps } from "../deps.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { closeAccount } from "../repositories/account.ts";
import { runAfter } from "../services/background.ts";
import { securityMessages } from "../services/emails.ts";

export const accountRoutes = ({ pool, getUser, payments, mail, background = runAfter, limiter: makeLimiter = makeUserLimiter }: Deps) => {
  const limiter = makeLimiter();
  return Router().delete("/account", requireSignIn({ getUser }), limiter, async (_req, res) => {
    // Cannot be undone, so a stolen old session must not be enough.
    if (!res.locals.freshSignIn) return void res.status(403).json({ error: "For your security, log out and sign in again, then close your account." });
    const userId = res.locals.userId;
    // Read first: the address is gone afterwards.
    const { rows } = await pool.query('select email from "user" where id = $1 and "emailVerified"', [userId]);
    const refused = await closeAccount(pool, userId, (pi) => payments.closeUnpaid(pi));
    if (refused) return void res.status(409).json({ error: refused });
    if (mail && rows[0]) background(mail(rows[0].email, securityMessages.accountClosed()));
    res.status(204).end();
  });
};
