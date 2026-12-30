import type { RequestHandler } from "express";

// Every 2raysremit.com subdomain can send our session cookie, so changes are accepted only from our own addresses.
// The phone app sends no Origin.
export const checkOrigin = (allowed: string[]): RequestHandler => (req, res, next) => {
  const origin = req.header("origin");
  if (!origin || req.method === "GET" || req.method === "HEAD" || allowed.includes(origin)) return next();
  res.status(403).json({ error: "Not allowed from this site." });
};

// Only the dashboard's own page may use /admin/api, even in a signed-in admin's browser.
export const onlyFrom = (own: string): RequestHandler => (req, res, next) => {
  const origin = req.header("origin");
  if (!origin || origin === own) return next();
  res.status(403).json({ error: "Not allowed from this site." });
};

// Only our web app may read the answers.
export const cors = (allowed: string[]): RequestHandler => (req, res, next) => {
  const origin = req.header("origin");
  res.vary("Origin");
  if (!origin || !allowed.includes(origin)) return next();
  res.set({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" });
  if (req.method !== "OPTIONS") return next();
  res.set({ "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE", "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key, x-captcha-response, x-device-id, x-device-name" });
  res.sendStatus(204);
};
