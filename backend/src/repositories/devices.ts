import type { Pool } from "pg";

const KEPT = 20; // per account, so made-up ids cannot fill the table

export const lockHolder = async (pool: Pool, userId: string): Promise<string | null> =>
  (await pool.query("select device_id from device_locks where user_id = $1", [userId])).rows[0]?.device_id ?? null;

// Remembers the device. A new one is trusted only while the account is not locked.
export async function seeDevice(pool: Pool, userId: string, deviceId: string, name: string) {
  const { rows } = await pool.query(
    `insert into user_devices (user_id, device_id, name, approved)
     select $1, $2, $3, not exists (select 1 from device_locks where user_id = $1)
     where exists (select 1 from user_devices where user_id = $1 and device_id = $2)
        or (select count(*) from user_devices where user_id = $1) < ${KEPT}
     on conflict (user_id, device_id) do update set name = $3, last_seen = now()
     returning approved`,
    [userId, deviceId, name],
  );
  return !!rows[0]?.approved;
}

export async function listDevices(pool: Pool, userId: string) {
  const { rows } = await pool.query("select device_id, ref, name, approved from user_devices where user_id = $1 order by first_seen", [userId]);
  return rows as { device_id: string; ref: string; name: string; approved: boolean }[];
}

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

export async function approveDevice(pool: Pool, userId: string, ref: string) {
  const { rowCount } = await pool.query("update user_devices set approved = true where user_id = $1 and ref::text = $2", [userId, ref]);
  return rowCount === 1;
}

// For support, when the locked phone is lost.
export async function unlockByEmail(pool: Pool, email: string) {
  const { rows } = await pool.query('select id from "user" where lower(email) = lower($1)', [email]);
  if (!rows[0]) return false;
  await unlock(pool, rows[0].id);
  return true;
}
