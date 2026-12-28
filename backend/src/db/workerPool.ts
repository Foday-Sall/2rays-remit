import pg from "pg";
import { logger } from "../services/logger.ts";

// A Worker may not keep a connection open between requests, so every query (or borrowed client)
// gets its own. Hyperdrive holds the real pool next to the database, which keeps this cheap.
export function perQueryPool(connectionString: () => string): pg.Pool {
  async function connect() {
    const client = new pg.Client({ connectionString: connectionString() });
    // The Workers socket also reports an "error" when we close it ourselves; that one is not worth logging.
    let closing = false;
    client.on("error", (e) => { if (!closing) logger.error({ err: e }, "Database connection lost"); });
    const close = () => { closing = true; return client.end(); };
    await client.connect();
    return Object.assign(client, { release: () => void close(), close });
  }
  async function query(text: string, params?: unknown[]) {
    const client = await connect();
    try {
      return await client.query(text, params);
    } finally {
      await client.close();
    }
  }
  return { connect, query, end: async () => {} } as unknown as pg.Pool;
}
