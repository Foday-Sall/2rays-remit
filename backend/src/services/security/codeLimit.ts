import { createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { logger } from "../system/logger.ts";

export const hashed = (text: string) => createHash("sha256").update(text.trim().toLowerCase()).digest("hex");

// One at a time per line, so requests sent together cannot all slip under a limit.
async function inTurn<T>(pool: Pool, line: string, work: (db: PoolClient) => Promise<T>) {
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select pg_advisory_xact_lock(hashtext($1))", [line]);
    const result = await work(db);
    await db.query("commit");
    return result;
  } catch (e) {
    await db.query("rollback").catch(() => {});
    throw e;
  } finally {
    db.release();
  }
}

// Counted per email or number, so changing IP addresses does not help. The total cap stops a flood across many of them.
export async function allowCode(pool: Pool, address: string, alert: (text: string) => void = () => {}) {
  const who = hashed(address);
  const r = await inTurn(pool, "code_sends", async (db) => {
    const { rows: [r] } = await db.query(
      `select p.codes_per_address, p.codes_per_hour, count(c.who) filter (where c.who = $1)::int as mine, count(c.who)::int as total
       from pricing_settings p left join code_sends c on c.code and c.sent_at > now() - interval '1 hour' where p.id = 1 group by p.id`,
      [who],
    );
    const allowed = r.mine < r.codes_per_address && r.total < r.codes_per_hour;
    if (allowed) await db.query("insert into code_sends (who) values ($1)", [who]);
    return { allowed, last: allowed && r.total + 1 === r.codes_per_hour, cap: r.codes_per_hour };
  });
  if (r.last) {
    logger.warn("Hourly code limit reached");
    alert(`CHECK THIS: ${r.cap} sign-in and PIN codes went out in one hour. No more are sent until it drops.`);
  }
  return r.allowed;
}

const SAME_ALERT_PER_HOUR = 3;

// Each kind of alert is counted alone, so repeating one can never hide another.
export function allowAlert(pool: Pool, address: string, subject: string) {
  const who = hashed(`${address}|${subject}`);
  return inTurn(pool, who, async (db) => (await db.query(
    `insert into code_sends (who, code) select $1::text, false
     where (select count(*) from code_sends where who = $1::text and sent_at > now() - interval '1 hour') < ${SAME_ALERT_PER_HOUR}`,
    [who],
  )).rowCount === 1);
}
