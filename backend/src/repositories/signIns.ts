import type { Pool } from "pg";
import { PAGE, PEOPLE } from "./adminSearch.ts";

const OPEN = `s."expiresAt" > now()`;
const ONLY: Record<string, string> = { open: `exists (select 1 from "session" s where s."userId" = u.id and ${OPEN})`, banned: "u.banned" };

export const addSignIn = (pool: Pool, s: { userId: string; method: string; ip?: string | null; userAgent?: string | null }) =>
  pool.query("insert into sign_ins (user_id, method, ip, user_agent) values ($1, $2, left($3, 60), left($4, 300))", [s.userId, s.method, s.ip || null, s.userAgent || null]);

// Newest accounts first.
export async function listAccounts(pool: Pool, only: string, search: string, after: string | null) {
  const { rows } = await pool.query(
    `select c.*, l.at as last_in, l.method, l.user_agent, (select count(*)::int from "session" s where s."userId" = c.id and ${OPEN}) as open,
            (select array_agg(distinct a."providerId") from "account" a where a."userId" = c.id) as providers
     from (select u.id, u.email, p.first_name || ' ' || p.last_name as name, u."createdAt" as joined, coalesce(u.banned, false) as banned
           from "user" u left join user_profiles p on p.user_id = u.id
           where ($1 = '%%' or u.id in (${PEOPLE})) and ${Object.hasOwn(ONLY, only) ? ONLY[only] : "true"}
             and ($2::text is null or (u."createdAt", u.id) < (select "createdAt", id from "user" where id = $2))
           order by u."createdAt" desc, u.id desc limit ${PAGE}) c
       left join lateral (select at, method, user_agent from sign_ins where user_id = c.id order by id desc limit 1) l on true
     order by c.joined desc, c.id desc`,
    [search, after],
  );
  return rows;
}

export async function latestSignIns(pool: Pool, before: string | null) {
  const { rows } = await pool.query(
    `select i.id, i.user_id, i.method, i.ip, i.user_agent, i.at, u.email, p.first_name || ' ' || p.last_name as name
     from sign_ins i join "user" u on u.id = i.user_id left join user_profiles p on p.user_id = i.user_id
     where $1::bigint is null or i.id < $1 order by i.id desc limit ${PAGE}`,
    [before],
  );
  return rows;
}

export async function countAccounts(pool: Pool) {
  const { rows } = await pool.query(
    `select (select count(*)::int from "user") as people, (select count(distinct s."userId")::int from "session" s where ${OPEN}) as open,
            (select count(*)::int from "user" where banned) as banned`,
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
    pool.query(`select id, method, ip, user_agent, at from sign_ins where user_id = $1 order by id desc limit ${PAGE}`, [id]),
  ]);
  return { ...person, sessions: sessions.rows, history: history.rows };
}

// Better Auth refuses a new session while "banned" is set.
export const ban = async (pool: Pool, id: string, reason: string) =>
  (await pool.query(
    `with banned as (update "user" set banned = true, "banReason" = $2, "banExpires" = null where id = $1 returning id),
          ended as (delete from "session" where "userId" in (select id from banned))
     select id from banned`,
    [id, reason],
  )).rowCount === 1;

export const unban = async (pool: Pool, id: string) =>
  (await pool.query(`update "user" set banned = false, "banReason" = null, "banExpires" = null where id = $1`, [id])).rowCount === 1;

export const endSessions = async (pool: Pool, id: string, sessionId: string | null) =>
  (await pool.query(`delete from "session" where "userId" = $1 and ($2::text is null or id = $2)`, [id, sessionId])).rowCount ?? 0;
