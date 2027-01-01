import type { Pool } from "pg";

const KEPT = 20; // per account, so made-up ids cannot fill the table

export const lockHolder = async (pool: Pool, userId: string): Promise<string | null> =>
  (await pool.query("select device_id from device_locks where user_id = $1", [userId])).rows[0]?.device_id ?? null;

// A new device is trusted only while the account is not locked.
// "added" is true the first time a second or later device shows up.
export async function seeDevice(pool: Pool, userId: string, deviceId: string, name: string) {
  // Most requests come from a device seen minutes ago, so those only read.
  const known = await pool.query(
    "select approved from user_devices where user_id = $1 and device_id = $2 and name = $3 and last_seen > now() - interval '10 minutes'",
    [userId, deviceId, name],
  );
  if (known.rows[0]) return { trusted: !!known.rows[0].approved, added: false };
  const before = Number((await pool.query("select count(*) from user_devices where user_id = $1", [userId])).rows[0].count);
  if (before >= KEPT) {
    // When the list is full, old and unapproved devices make room, or a new phone could never be approved.
    await pool.query(
      `delete from user_devices d where user_id = $1 and device_id <> $2 and last_seen < now() - case when approved then interval '30 days' else interval '1 day' end
         and not exists (select 1 from device_locks l where l.user_id = d.user_id and l.device_id = d.device_id)`,
      [userId, deviceId],
    );
  }
  const { rows } = await pool.query(
    `insert into user_devices (user_id, device_id, name, approved)
     select $1, $2, $3, not exists (select 1 from device_locks where user_id = $1)
     where exists (select 1 from user_devices where user_id = $1 and device_id = $2)
        or (select count(*) from user_devices where user_id = $1) < ${KEPT}
     on conflict (user_id, device_id) do update set name = $3, last_seen = now()
     returning approved, (xmax = 0) as inserted`,
    [userId, deviceId, name],
  );
  return { trusted: !!rows[0]?.approved, added: !!rows[0]?.inserted && before > 0 };
}

export async function listDevices(pool: Pool, userId: string) {
  const { rows } = await pool.query("select device_id, ref, name, approved from user_devices where user_id = $1 order by first_seen", [userId]);
  return rows as { device_id: string; ref: string; name: string; approved: boolean }[];
}

// A phone seen only today could be a thief's, unless it is the only one there is.
export const isNewcomer = async (pool: Pool, userId: string, deviceId: string) => !!(await pool.query(
  `select 1 from user_devices where user_id = $1 and device_id <> $2
     and not exists (select 1 from user_devices where user_id = $1 and device_id = $2 and first_seen < now() - interval '1 day') limit 1`,
  [userId, deviceId],
)).rowCount;

// Locking keeps this device and drops the trust in every other one.
export async function lockTo(pool: Pool, userId: string, deviceId: string) {
  await pool.query("insert into device_locks (user_id, device_id) values ($1, $2) on conflict (user_id) do nothing", [userId, deviceId]);
  await pool.query(
    "update user_devices set approved = (device_id = (select device_id from device_locks where user_id = $1)) where user_id = $1",
    [userId],
  );
}

export async function unlock(pool: Pool, userId: string) {
  await pool.query("delete from device_locks where user_id = $1", [userId]);
  await pool.query("update user_devices set approved = true where user_id = $1", [userId]);
}

export async function approveDevice(pool: Pool, userId: string, ref: string): Promise<string | null> {
  const { rows } = await pool.query("update user_devices set approved = true where user_id = $1 and ref::text = $2 returning name", [userId, ref]);
  return rows[0]?.name ?? null;
}

// For support, when the locked phone is lost.
export async function unlockByEmail(pool: Pool, email: string) {
  const { rows } = await pool.query('select id from "user" where email = lower($1)', [email]); // Better Auth keeps every address in small letters
  if (!rows[0]) return null;
  await unlock(pool, rows[0].id);
  return rows[0].id as string;
}
