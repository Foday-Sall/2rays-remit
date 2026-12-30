import pg from "pg";
import { env } from "../config/env.ts";
import { logger } from "../services/system/logger.ts";

export const pool = new pg.Pool({
  connectionString: env("DATABASE_URL", "postgres://tworays:tworays@localhost:5432/tworays"),
  // Without time limits one stuck query holds requests open for ever.
  connectionTimeoutMillis: 5_000,
  statement_timeout: 15_000,
  idle_in_transaction_session_timeout: 15_000, // an unfinished transaction keeps rows locked
});
// When Postgres restarts, a dropped connection reports an error. Without a listener that stops the whole server.
pool.on("error", (e) => logger.error({ err: e }, "Database connection lost"));
pool.on("connect", (client) => void client.on("error", () => {}));
