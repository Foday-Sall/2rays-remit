import pg from "pg";
import { env } from "../config/env.ts";
import { logger } from "../services/logger.ts";

export const pool = new pg.Pool({ connectionString: env("DATABASE_URL", "postgres://tworays:tworays@localhost:5432/tworays") });
// Postgres restarting drops idle connections; without a listener that would crash the server.
pool.on("error", (e) => logger.error({ err: e }, "Database connection lost"));
