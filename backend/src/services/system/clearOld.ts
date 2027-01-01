import type { Pool } from "pg";

// Better Auth keeps ended sessions and old limit counts for ever.
export async function clearOld(pool: Pool) {
  await pool.query(`delete from "rateLimit" where "lastRequest" < $1`, [Date.now() - 24 * 3600_000]);
  await pool.query(`delete from "session" where "expiresAt" < now()`);
  await pool.query(`delete from "verification" where "expiresAt" < now()`);
  await pool.query("delete from code_sends where sent_at < now() - interval '1 day'");
  await pool.query("delete from sign_ins where at < now() - interval '1 year'");
}
