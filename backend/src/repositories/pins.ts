import type { Pool } from "pg";

type Hashed = { salt: string; hash: string };

export const hasPin = async (pool: Pool, userId: string) => !!(await pool.query("select 1 from user_pins where user_id = $1", [userId])).rowCount;

// False when there is a PIN already and it may not be replaced.
export async function savePin(pool: Pool, userId: string, pin: Hashed, mayReplace: boolean) {
  const { rowCount } = await pool.query(
    "insert into user_pins (user_id, salt, pin_hash) values ($1, $2, $3) on conflict (user_id) do update set salt = $2, pin_hash = $3, fails = 0, locked_until = null where $4::boolean",
    [userId, pin.salt, pin.hash, mayReplace],
  );
  return !!rowCount;
}

export const removePin = async (pool: Pool, userId: string) => !!(await pool.query("delete from user_pins where user_id = $1", [userId])).rowCount;

// Counted before checking, so many requests at once cannot skip the lock. Null when locked, or when there is no PIN.
// Every 5th wrong try locks: 30s, 60s, 120s, up to 15 minutes.
export async function countTry(pool: Pool, userId: string): Promise<(Hashed & { fails: number }) | null> {
  const { rows } = await pool.query(
    `update user_pins set fails = fails + 1,
       locked_until = case when (fails + 1) % 5 = 0 then now() + make_interval(secs => least(30 * power(2, least((fails + 1) / 5 - 1, 10)), 900)) end
     where user_id = $1 and (locked_until is null or locked_until <= now())
     returning salt, pin_hash as hash, fails`,
    [userId],
  );
  return rows[0] ?? null;
}

export const clearTries = (pool: Pool, userId: string) => pool.query("update user_pins set fails = 0, locked_until = null where user_id = $1", [userId]);

export async function secondsLocked(pool: Pool, userId: string): Promise<{ seconds: number } | null> {
  const { rows } = await pool.query("select ceil(extract(epoch from locked_until - now()))::int as seconds from user_pins where user_id = $1", [userId]);
  return rows[0] ?? null;
}
