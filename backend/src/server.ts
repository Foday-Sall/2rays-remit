import { fileURLToPath } from "node:url";
import { auth } from "./auth/auth.ts";
import { env } from "./config/env.ts";
import { migrate } from "./db/migrate.ts";
import { pool } from "./db/pool.ts";
import { logger } from "./services/logger.ts";
import { clearOld } from "./services/clearOld.ts";
import { startRetryJob } from "./services/retryJob.ts";
import { wire } from "./wire.ts";

await migrate(pool);

const { app, payouts } = wire(pool, auth, { adminDir: fileURLToPath(new URL("../admin", import.meta.url)) });

startRetryJob(payouts);
setInterval(() => void clearOld(pool).catch((e) => logger.error({ err: e }, "Clean-up failed")), 3600_000).unref();
const port = Number(env("PORT", "3000"));
// Only Caddy on this machine may connect: a direct visitor could fake the IP address the rate limits trust.
const server = app.listen(port, env("HOST", "127.0.0.1"), () => logger.info({ port }, "2Rays backend listening"));

// A restart lets requests that are already running finish, so nobody's payment is cut off half way.
process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 20_000).unref();
});
