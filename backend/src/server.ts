import { fileURLToPath } from "node:url";
import { auth } from "./auth/auth.ts";
import { env } from "./config/env.ts";
import { pending } from "./db/migrate.ts";
import { pool } from "./db/pool.ts";
import { makeAddressLimiter } from "./middleware/rateLimit.ts";
import { logger } from "./services/system/logger.ts";
import { clearOld } from "./services/system/clearOld.ts";
import { startRetryJob } from "./services/payouts/retryJob.ts";
import { wire } from "./wire.ts";

// The API's login may not change tables, so deploy/database.sh does it first.
const waiting = await pending(pool);
if (waiting.length) throw new Error(`Run "npm run migrate" first. Waiting: ${waiting.join(", ")}`);

const { app, payouts, disputes, refunds } = wire(pool, auth, { perAddress: makeAddressLimiter(), adminDir: fileURLToPath(new URL("../../web/admin/dist", import.meta.url)) });

startRetryJob(payouts);
const hourly = () => {
  void clearOld(pool).catch((e) => logger.error({ err: e }, "Clean-up failed"));
  void disputes.sync().catch((e) => logger.error({ err: e }, "Disputes could not be read"));
  void refunds.sync().catch((e) => logger.error({ err: e }, "Refunds could not be read"));
};
setTimeout(hourly, 60_000).unref();
setInterval(hourly, 3600_000).unref();
const port = Number(env("PORT", "3000"));
// Only Caddy on this machine may connect. A direct visitor could fake the address the limits count.
const server = app.listen(port, env("HOST", "127.0.0.1"), () => logger.info({ port }, "2Rays backend listening"));

// On a restart, running requests finish first, so no payment is cut off.
process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 20_000).unref();
});
