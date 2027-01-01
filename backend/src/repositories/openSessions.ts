import type { Pool } from "pg";
import { PAGE } from "./adminSearch.ts";

// Everyone's open sessions, newest first. The token is never read: whoever holds it is signed in as that person.
export async function openSessions(pool: Pool, after: string | null) {
  const { rows } = await pool.query(
    `select s.id, s."userId" as user_id, s."createdAt" as since, s."updatedAt" as seen, s."ipAddress" as ip, s."userAgent" as user_agent,
            u.email, p.first_name || ' ' || p.last_name as name
     from "session" s join "user" u on u.id = s."userId" left join user_profiles p on p.user_id = u.id
     where s."expiresAt" > now() and ($1::text is null or (s."createdAt", s.id) < (select "createdAt", id from "session" where id = $1))
     order by s."createdAt" desc, s.id desc limit ${PAGE}`,
    [after],
  );
  return rows;
}

// What people sign in with, and from what.
export async function whatPeopleUse(pool: Pool) {
  const [providers, agents] = await Promise.all([
    pool.query(`select "providerId" as id, count(*)::int as people from "account" group by 1 order by 2 desc limit 10`),
    pool.query(`select "userAgent" as agent, count(*)::int as sessions from "session" where "expiresAt" > now() group by 1 order by 2 desc limit 500`),
  ]);
  return { providers: providers.rows, agents: agents.rows };
}
