import type { Pool } from "pg";

export const signOutAdmin = (pool: Pool, email: string) =>
  pool.query("insert into admin_signouts (email) values ($1) on conflict (email) do update set signed_out_at = now()", [email]);

export const signedOutSince = async (pool: Pool, email: string, issuedAt: number) =>
  !!(await pool.query("select 1 from admin_signouts where email = $1 and signed_out_at >= to_timestamp($2)", [email, issuedAt])).rowCount;
