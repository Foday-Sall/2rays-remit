import { AsyncLocalStorage } from "node:async_hooks";
import pg from "pg";
import { logger } from "../services/logger.ts";

type Conn = pg.Client & { broken: boolean; close(): Promise<void>; release(): void };
type Scope = { idle: Conn[]; open: boolean };
const scopes = new AsyncLocalStorage<Scope>();

// A Worker may not keep a connection between requests, but inside one request the same connection is used
// again and again. Opening one costs several trips, and a single request asks the database many things.
export async function withConnections<T>(work: () => Promise<T>): Promise<T> {
  const scope: Scope = { idle: [], open: true };
  try {
    return await scopes.run(scope, work);
  } finally {
    scope.open = false;
    await Promise.allSettled(scope.idle.splice(0).map((c) => c.close()));
  }
}

// Hyperdrive holds the real pool next to the database. Work that outlives its request opens its own connection.
export function requestPool(connectionString: () => string): pg.Pool {
  async function connect(): Promise<Conn> {
    const scope = scopes.getStore();
    const waiting = scope?.open ? scope.idle.pop() : undefined;
    if (waiting) return waiting;
    const client = new pg.Client({ connectionString: connectionString() });
    // The Workers socket also reports an "error" when we close it ourselves; that one is not worth logging.
    let closing = false;
    const conn: Conn = Object.assign(client, {
      broken: false,
      close: () => { closing = true; return client.end(); },
      release: () => {
        if (scope?.open && !conn.broken) scope.idle.push(conn);
        else void conn.close().catch(() => {});
      },
    });
    client.on("error", (e) => { conn.broken = true; if (!closing) logger.error({ err: e }, "Database connection lost"); });
    await client.connect();
    return conn;
  }
  async function query(text: string, params?: unknown[]) {
    const conn = await connect();
    try {
      return await conn.query(text, params);
    } finally {
      conn.release();
    }
  }
  return { connect, query, end: async () => {} } as unknown as pg.Pool;
}
