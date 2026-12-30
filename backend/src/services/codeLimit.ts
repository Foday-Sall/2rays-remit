import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { logger } from "./logger.ts";

// Counted per email or number, so changing IP addresses does not help. The total cap stops a flood across many of them.
export async function allowCode(pool: Pool, address: string, alert: (text: string) => void = () => {}) {
  const who = createHash("sha256").update(address.trim().toLowerCase()).digest("hex");
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select pg_advisory_xact_lock(hashtext('code_sends'))");
    const { rows: [r] } = await db.query(
      `select p.codes_per_address, p.codes_per_hour, count(c.who) filter (where c.who = $1)::int as mine, count(c.who)::int as total
       from pricing_settings p left join code_sends c on c.sent_at > now() - interval '1 hour' where p.id = 1 group by p.id`,
      [who],
    );
    const allowed = r.mine < r.codes_per_address && r.total < r.codes_per_hour;
    if (allowed) await db.query("insert into code_sends (who) values ($1)", [who]);
    await db.query("commit");
    if (allowed && r.total + 1 === r.codes_per_hour) {
      logger.warn("Hourly code limit reached");
      alert(`CHECK THIS: ${r.codes_per_hour} sign-in and PIN codes went out in one hour. No more are sent until it drops.`);
    }
    return allowed;
  } catch (e) {
    await db.query("rollback").catch(() => {});
    throw e;
  } finally {
    db.release();
  }
}
