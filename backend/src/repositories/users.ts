import type { Pool } from "pg";

export const verifiedEmail = async (pool: Pool, userId: string): Promise<string | null> =>
  (await pool.query('select email from "user" where id = $1 and "emailVerified"', [userId])).rows[0]?.email ?? null;

export const signOutOthers = (pool: Pool, userId: string, sessionId = "") =>
  pool.query('delete from "session" where "userId" = $1 and id <> $2', [userId, sessionId]);
