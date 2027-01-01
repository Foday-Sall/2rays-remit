import type { Pool } from "pg";
import { stepPassed } from "./codeWait.ts";

const CODE_TRIES = 5;

// Longer waits each time and five an hour, so nobody can flood an inbox or keep guessing with new codes. False when it is too soon.
export async function saveCode(pool: Pool, userId: string, hash: string) {
  const { rowCount } = await pool.query(
    `insert into pin_codes (user_id, code_hash, expires_at) values ($1, $2, now() + interval '10 minutes')
     on conflict (user_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0, sent_at = now(),
       window_start = case when pin_codes.window_start < now() - interval '1 hour' then now() else pin_codes.window_start end,
       sends = case when pin_codes.window_start < now() - interval '1 hour' then 1 else pin_codes.sends + 1 end
     where (${stepPassed} or pin_codes.window_start < now() - interval '1 hour') and (pin_codes.window_start < now() - interval '1 hour' or pin_codes.sends < 5)`,
    [userId, hash],
  );
  return !!rowCount;
}

// Counted before comparing, so many requests at once cannot get extra tries. Null when the code is over.
export async function countCodeTry(pool: Pool, userId: string): Promise<string | null> {
  const { rows } = await pool.query("update pin_codes set tries = tries + 1 where user_id = $1 and expires_at > now() and tries < $2 returning code_hash", [userId, CODE_TRIES]);
  return rows[0]?.code_hash ?? null;
}

export const giveTryBack = (pool: Pool, userId: string) => pool.query("update pin_codes set tries = tries - 1 where user_id = $1", [userId]);

// Works once: a second request with the same code finds nothing.
export const useCode = async (pool: Pool, userId: string, hash: string) =>
  !!(await pool.query("delete from pin_codes where user_id = $1 and code_hash = $2", [userId, hash])).rowCount;
