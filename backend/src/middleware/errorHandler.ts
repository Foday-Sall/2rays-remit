import type { ErrorRequestHandler } from "express";
import { BadRequest } from "../errors.ts";
import { logger } from "../services/system/logger.ts";

export const errorHandler: ErrorRequestHandler = (e, _req, res, next) => {
  if (res.headersSent) {
    logger.error({ err: e }, "Failed after answering");
    return next(e);
  }
  if (e instanceof BadRequest) return void res.status(400).json({ error: e.message });
  if (e?.type === "entity.parse.failed") return void res.status(400).json({ error: "That request could not be read." });
  // Express marks the caller's mistakes, such as a body that is too large, with a 4xx status.
  if (e?.status >= 400 && e?.status < 500) return void res.status(e.status).json({ error: "That request could not be read." });
  // A character the database cannot hold, such as a zero byte.
  if (e?.code === "22021") return void res.status(400).json({ error: "That request could not be read." });
  logger.error({ err: e }, "Request failed");
  res.status(500).json({ error: "Something went wrong." });
};
