import type { RequestHandler } from "express";
import type { Deps } from "../deps.ts";

const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;

// An admin is a verified email on the ADMIN_EMAILS list. Taking it off the list shuts that person out at once.
export const requireAdmin = ({ getUser, adminEmails = [] }: Pick<Deps, "getUser" | "adminEmails">): RequestHandler => async (req, res, next) => {
  const user = await getUser(req.headers);
  if (!user) return void res.status(401).json({ error: "Please sign in." });
  res.locals.userId = user.id; // for the log
  if (!user.emailVerified || !user.email || !adminEmails.includes(user.email.toLowerCase())) {
    return void res.status(403).json({ error: "This account is not an admin." });
  }
  // Money moves from here, so an old sign-in is not enough.
  if (!(Date.now() - (user.signedInAt ?? 0) < ADMIN_SESSION_MS)) return void res.status(401).json({ error: "Sign in again to continue." });
  res.locals.admin = user.email.toLowerCase();
  next();
};
