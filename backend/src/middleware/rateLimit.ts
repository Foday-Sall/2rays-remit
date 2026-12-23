import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

// For the money-moving POSTs and PIN changes. Status polling (GET /transfers/:id) must stay unlimited.
// Counted per signed-in user (requireSignIn runs first); IP is only the fallback.
// A new limiter per app, so each app (and each test) starts with its own count.
export const makeUserLimiter = (): RequestHandler => rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req, res) => (res.locals.userId ? `user:${res.locals.userId}` : `ip:${ipKeyGenerator(req.ip ?? "")}`),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many attempts. Wait a minute and try again." },
});
