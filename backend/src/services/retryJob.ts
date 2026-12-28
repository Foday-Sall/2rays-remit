import type { PayoutService } from "./payout.ts";
import { logger } from "./logger.ts";

// Every 2 minutes (the Worker uses a Cron Trigger instead). Each transfer is claimed before it is
// worked on, so several copies can run without taking the same one.
export function startRetryJob(service: PayoutService, everyMs = 120_000) {
  // Caught here: a database outage must not crash the server.
  const timer = setInterval(() => void service.retryStuck().catch((e) => logger.error({ err: e }, "Retry job failed")), everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
