import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";

// Off unless ADMIN_API_KEY is set. A wrong key looks the same as a missing route.
export const requireAdminKey = (adminKey?: string): RequestHandler => (req, res, next) => {
  const given = Buffer.from(req.header("x-admin-key") ?? "");
  const wanted = Buffer.from(adminKey ?? "");
  if (!adminKey || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return void res.status(404).json({ error: "Not found." });
  next();
};
