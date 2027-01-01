import type pg from "pg";

// As if these test sign-ins had just given their PIN.
export async function givePin(pool: pg.Pool, ...users: string[]) {
  await pool.query("insert into user_pins (user_id, salt, pin_hash, ok_session, ok_until) select u, 's', 'h', '', now() + interval '1 day' from unnest($1::text[]) u on conflict (user_id) do update set ok_session = '', ok_until = now() + interval '1 day'", [users]);
}
