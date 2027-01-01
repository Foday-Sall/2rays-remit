import type { Pool } from "pg";
import { hashed } from "../services/security/codeLimit.ts";

// One minute after the first reset code, three after the second, ten after that.
const STEP_SECONDS = "case pin_codes.sends when 1 then 60 when 2 then 180 else 600 end";
export const stepPassed = `pin_codes.sent_at <= now() - (${STEP_SECONDS}) * interval '1 second'`;

// Seconds until this person may ask again, counting the hourly limits too. Zero means now.
export async function codeWait(pool: Pool, userId: string, email: string) {
  const { rows: [r] } = await pool.query(
    `select ceil(greatest(0,
       (select extract(epoch from greatest(
          case when window_start < now() - interval '1 hour' then now() else sent_at + (${STEP_SECONDS}) * interval '1 second' end,
          case when sends >= 5 then window_start + interval '1 hour' else now() end) - now())
        from pin_codes where user_id = $1),
       (select extract(epoch from c.sent_at + interval '1 hour' - now()) from code_sends c, pricing_settings p
        where p.id = 1 and c.code and c.who = $2 and c.sent_at > now() - interval '1 hour'
        order by c.sent_at desc offset greatest((select codes_per_address from pricing_settings where id = 1) - 1, 0) limit 1)
     ))::int as seconds`,
    [userId, hashed(email)],
  );
  return r.seconds as number;
}
