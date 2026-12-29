import type { Pool } from "pg";

// Sign-in leaves rows behind for ever: one per address that ever called, and every ended session.
export async function clearOld(pool: Pool) {
  await pool.query(`delete from "rateLimit" where "lastRequest" < $1`, [Date.now() - 24 * 3600_000]);
  await pool.query(`delete from "session" where "expiresAt" < now()`);
  await pool.query(`delete from "verification" where "expiresAt" < now()`);
}
