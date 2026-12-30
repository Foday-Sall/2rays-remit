import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

// Counted per signed-in user, so it runs after requireSignIn.
export const makeUserLimiter = (): RequestHandler => rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req, res) => (res.locals.userId ? `user:${res.locals.userId}` : `ip:${ipKeyGenerator(req.ip ?? "")}`),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many attempts. Wait a minute and try again." },
});

// The limit is high because a whole mobile network can share one address.
// Payment notices are not counted: Stripe sends many from few addresses.
export const makeAddressLimiter = (limit = 600): RequestHandler => rateLimit({
  windowMs: 60_000,
  limit,
  skip: (req) => req.path === "/webhooks/stripe",
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: "Too many requests. Wait a minute and try again." },
});
