import type { Pool } from "pg";
import { PAGE, PEOPLE } from "./adminSearch.ts";

const OPEN = `s."expiresAt" > now()`;

type From = { ip?: string | null; userAgent?: string | null };

export const addSignIn = (pool: Pool, s: From & { userId: string; method: string; refused?: string }) =>
  pool.query("insert into sign_ins (user_id, method, ip, user_agent, refused) values ($1, $2, left($3, 60), left($4, 300), $5)", [s.userId, s.method, s.ip || null, s.userAgent || null, s.refused ?? null]);

// Only for an account that exists, so strangers cannot fill the table.
export const addRefusedCode = (pool: Pool, s: From & { email?: string | null; phone?: string | null }) =>
  pool.query(
    `insert into sign_ins (user_id, method, ip, user_agent, refused)
     select id, $2, left($3, 60), left($4, 300), 'code' from "user" where ${s.email ? "email = lower($1)" : '"phoneNumber" = $1'}`,
    [String(s.email || s.phone), s.email ? "email" : "phone", s.ip || null, s.userAgent || null],
  );

export const isBanned = async (pool: Pool, userId: string) => !!(await pool.query('select 1 from "user" where id = $1 and banned', [userId])).rowCount;

// Newest accounts first.
export async function listAccounts(pool: Pool, only: string, search: string, after: string | null) {
  const { rows } = await pool.query(
    `select c.*, l.at as last_in, l.method, l.user_agent, (select count(*)::int from "session" s where s."userId" = c.id and ${OPEN}) as open,
            (select array_agg(distinct a."providerId") from "account" a where a."userId" = c.id) as providers
     from (select u.id, u.email, p.first_name || ' ' || p.last_name as name, u."createdAt" as joined, coalesce(u.banned, false) as banned
           from "user" u left join user_profiles p on p.user_id = u.id
           where ($1 = '%%' or u.id in (${PEOPLE})) and ${only === "banned" ? "u.banned" : "true"}
             and ($2::text is null or (u."createdAt", u.id) < (select "createdAt", id from "user" where id = $2))
           order by u."createdAt" desc, u.id desc limit ${PAGE}) c
       left join lateral (select at, method, user_agent from sign_ins where user_id = c.id and refused is null order by id desc limit 1) l on true
     order by c.joined desc, c.id desc`,
    [search, after],
  );
  return rows;
}

export async function latestSignIns(pool: Pool, before: string | null, refused: boolean) {
  const { rows } = await pool.query(
    `select i.id, i.user_id, i.method, i.ip, i.user_agent, i.at, i.refused, u.email, p.first_name || ' ' || p.last_name as name
     from sign_ins i join "user" u on u.id = i.user_id left join user_profiles p on p.user_id = i.user_id
     where i.refused is ${refused ? "not null" : "null"} and ($1::bigint is null or i.id < $1) order by i.id desc limit ${PAGE}`,
    [before],
  );
  return rows;
}

export async function countAccounts(pool: Pool) {
  const { rows } = await pool.query(
    `select (select count(*)::int from "user") as people, (select count(*)::int from "session" s where ${OPEN}) as sessions,
            (select count(*)::int from "user" where banned) as banned,
            (select count(*)::int from sign_ins where refused is not null and at > now() - interval '30 days') as refused`,
  );
  return rows[0];
}

// The session's token is never read: whoever holds it is signed in as that person.
export async function oneAccount(pool: Pool, id: string) {
  const { rows: [person] } = await pool.query(
    `select u.id, u.email, p.first_name || ' ' || p.last_name as name, u."createdAt" as joined, coalesce(u.banned, false) as banned, u."banReason" as ban_reason,
            (select array_agg(distinct a."providerId") from "account" a where a."userId" = u.id) as providers
     from "user" u left join user_profiles p on p.user_id = u.id where u.id = $1`,
    [id],
  );
  if (!person) return null;
  const [sessions, history] = await Promise.all([
    pool.query(`select s.id, s."createdAt" as since, s."updatedAt" as seen, s."ipAddress" as ip, s."userAgent" as user_agent from "session" s where s."userId" = $1 and ${OPEN} order by s."createdAt" desc limit ${PAGE}`, [id]),
    pool.query(`select id, method, ip, user_agent, at, refused from sign_ins where user_id = $1 order by id desc limit ${PAGE}`, [id]),
  ]);
  return { ...person, sessions: sessions.rows, history: history.rows };
}

// Better Auth refuses a new session while "banned" is set. Money that was not sent yet waits too, also from another account in the same name.
export const ban = async (pool: Pool, id: string, reason: string) =>
  (await pool.query(
    `with banned as (update "user" set banned = true, "banReason" = $2, "banExpires" = null where id = $1 returning id),
          ended as (delete from "session" where "userId" in (select id from banned)),
          stopped as (insert into blocked_users (user_id, blocked_by, reason) select id, 'ban', $2 from banned on conflict do nothing)
     select id from banned`,
    [id, reason],
  )).rowCount === 1;

export const unban = async (pool: Pool, id: string) =>
  (await pool.query(
    `with owing as (
       select 1 from disputes d join transfers t on t.stripe_payment_intent_id = d.payment_intent_id join pricing_settings p on p.id = 1 and p.block_on_dispute
       where t.user_id = $1 and d.status not in ('won', 'warning_closed')
     ), kept as (update blocked_users set blocked_by = 'dispute', reason = null where user_id = $1 and blocked_by = 'ban' and exists (select 1 from owing)),
     freed as (delete from blocked_users where user_id = $1 and blocked_by = 'ban' and not exists (select 1 from owing))
     update "user" set banned = false, "banReason" = null, "banExpires" = null where id = $1`,
    [id],
  )).rowCount === 1;

export const endSessions = async (pool: Pool, id: string, sessionId: string | null) =>
  (await pool.query(`delete from "session" where "userId" = $1 and ($2::text is null or id = $2)`, [id, sessionId])).rowCount ?? 0;
