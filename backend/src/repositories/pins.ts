import type { Pool } from "pg";

type Hashed = { salt: string; hash: string; digits: number };

// Null when there is no PIN.
export const pinDigits = async (pool: Pool, userId: string): Promise<number | null> =>
  (await pool.query("select digits from user_pins where user_id = $1", [userId])).rows[0]?.digits ?? null;

// False when there is a PIN already and it may not be replaced.
export async function savePin(pool: Pool, userId: string, pin: Hashed, mayReplace: boolean) {
  const { rowCount } = await pool.query(
    "insert into user_pins (user_id, salt, pin_hash, digits) values ($1, $2, $3, $5) on conflict (user_id) do update set salt = $2, pin_hash = $3, digits = $5, fails = 0, locked_until = null where $4::boolean",
    [userId, pin.salt, pin.hash, mayReplace, pin.digits],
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
     returning salt, pin_hash as hash, digits, fails`,
    [userId],
  );
  return rows[0] ?? null;
}

export const clearTries = (pool: Pool, userId: string) => pool.query("update user_pins set fails = 0, locked_until = null where user_id = $1", [userId]);

export async function secondsLocked(pool: Pool, userId: string): Promise<{ seconds: number } | null> {
  const { rows } = await pool.query("select greatest(coalesce(ceil(extract(epoch from locked_until - now())), 0), 1)::int as seconds from user_pins where user_id = $1", [userId]);
  return rows[0] ?? null;
}

// The test and local sign-ins have no session id, so an empty one stands for it.
export const allowSending = (pool: Pool, userId: string, sessionId?: string) =>
  pool.query("update user_pins set ok_session = $2, ok_until = now() + interval '15 minutes' where user_id = $1", [userId, sessionId ?? ""]);

export const maySend = async (pool: Pool, userId: string, sessionId?: string) =>
  !!(await pool.query("select 1 from user_pins where user_id = $1 and ok_session = $2 and ok_until > now()", [userId, sessionId ?? ""])).rowCount;
