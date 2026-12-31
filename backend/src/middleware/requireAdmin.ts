import type { RequestHandler } from "express";
import type { Deps } from "../deps.ts";

const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;

// An admin is a proven email on the ADMIN_EMAILS list. Taking it off the list shuts that person out at once.
// With Cloudflare Access in front, only its signed pass proves the email. Without it, a Google sign-in does.
export const requireAdmin = ({ getUser, access, adminEmails = [] }: Pick<Deps, "getUser" | "access" | "adminEmails">): RequestHandler => async (req, res, next) => {
  const refuse = (status: number, error: string) => void res.status(status).json({ error, access: !!access });
  let email: string | null;
  if (access) {
    email = await access(req.header("cf-access-jwt-assertion") ?? "");
    if (!email) return refuse(401, "Please sign in.");
  } else {
    const user = await getUser(req.headers);
    if (!user) return refuse(401, "Please sign in.");
    res.locals.userId = user.id; // for the log
    email = user.emailVerified && user.email ? user.email.toLowerCase() : null;
    // Money moves from here, so an old sign-in is not enough.
    if (email && adminEmails.includes(email) && !(Date.now() - (user.signedInAt ?? 0) < ADMIN_SESSION_MS)) return refuse(401, "Sign in again to continue.");
  }
  if (!email || !adminEmails.includes(email)) return refuse(403, "This account is not an admin.");
  res.locals.admin = email;
  next();
};
