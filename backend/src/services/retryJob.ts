import type { Pool } from "pg";
import type { PayoutService } from "./payout.ts";
import { logger } from "./logger.ts";

// Every 2 minutes. The advisory lock lets several server copies run without paying a transfer twice.
export function startRetryJob(pool: Pool, service: PayoutService, everyMs = 120_000) {
  async function run() {
    const client = await pool.connect();
    try {
      if (!(await client.query("select pg_try_advisory_lock(7001) as ok")).rows[0].ok) return;
      await service.retryStuck();
    } finally {
      client.release(true); // closing the connection also drops the lock
    }
  }
  // Caught here: a database outage must not crash the server.
  const timer = setInterval(() => void run().catch((e) => logger.error({ err: e }, "Retry job failed")), everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
