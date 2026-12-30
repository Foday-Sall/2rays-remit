import type { PayoutService } from "./payout.ts";
import { logger } from "../system/logger.ts";

// The Worker uses a Cron Trigger instead.
export function startRetryJob(service: PayoutService, everyMs = 120_000) {
  // A database outage must not crash the server.
  const timer = setInterval(() => void service.retryStuck().catch((e) => logger.error({ err: e }, "Retry job failed")), everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
