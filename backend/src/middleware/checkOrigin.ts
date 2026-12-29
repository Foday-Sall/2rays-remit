import type { RequestHandler } from "express";

// The session is a cookie, and every 2raysremit.com subdomain counts as the same site to a browser.
// So a change sent by a web page is accepted only from our own addresses. The phone app sends no Origin.
export const checkOrigin = (allowed: string[]): RequestHandler => (req, res, next) => {
  const origin = req.header("origin");
  if (!origin || req.method === "GET" || req.method === "HEAD" || allowed.includes(origin)) return next();
  res.status(403).json({ error: "Not allowed from this site." });
};

// Lets our own web app read the answers. No other site is named, so browsers keep them out.
export const cors = (allowed: string[]): RequestHandler => (req, res, next) => {
  const origin = req.header("origin");
  res.vary("Origin");
  if (!origin || !allowed.includes(origin)) return next();
  res.set({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" });
  if (req.method !== "OPTIONS") return next();
  res.set({ "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE", "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key, x-captcha-response, x-device-id, x-device-name" });
  res.sendStatus(204);
};
