import type { Response } from "express";
import type { Pool } from "pg";

// Every change an admin makes is written down with who made it.
export const record = (pool: Pool, who: string, action: string, target: string, detail = "") =>
  pool.query("insert into admin_audit (admin_email, action, target, detail) values ($1, $2, $3, left($4, 300))", [who.slice(0, 200), action, target.slice(0, 120), detail]);

export const audit = (pool: Pool, res: Response, action: string, target: string, detail = "") => record(pool, res.locals.admin, action, target, detail);
