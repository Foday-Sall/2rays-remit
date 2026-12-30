import type { Response } from "express";
import type { Pool } from "pg";

// Every change an admin makes is written down with their email.
export const audit = (pool: Pool, res: Response, action: string, target: string, detail = "") =>
  pool.query("insert into admin_audit (admin_email, action, target, detail) values ($1, $2, $3, left($4, 300))", [res.locals.admin, action, target.slice(0, 120), detail]);
