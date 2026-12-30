import type { RequestHandler } from "express";
import { logger } from "../services/system/logger.ts";

export const logRefusals: RequestHandler = (req, res, next) => {
  res.once("finish", () => {
    if (res.statusCode !== 403 && res.statusCode !== 429) return;
    logger.warn({ status: res.statusCode, method: req.method, path: req.originalUrl.split("?")[0].slice(0, 200), user: res.locals.userId ?? res.locals.admin, ip: req.ip }, "Refused");
  });
  next();
};
