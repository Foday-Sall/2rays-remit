// The same app as server.ts, for Cloudflare Workers.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env, waitUntil } from "cloudflare:workers";
import type { RequestHandler } from "express";
import { createAuth } from "./auth/createAuth.ts";
import type { SendEmail } from "./services/messages/notify.ts";
import { HELP } from "./services/messages/layout.ts";
import { env as setting } from "./config/env.ts";
import { requestPool, withConnections } from "./db/workerPool.ts";
import { clearOld } from "./services/system/clearOld.ts";
import { logFailure, type Background } from "./services/system/background.ts";
import { logger } from "./services/system/logger.ts";
import { wire } from "./wire.ts";

type Bindings = {
  HYPERDRIVE: { connectionString: string };
  EMAIL: { send(message: { from: { email: string; name: string }; to: string; replyTo: string; subject: string; text: string; html?: string }): Promise<unknown> };
  USER_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
};
const bindings = env as unknown as Bindings;

const background: Background = (work) => waitUntil(work.catch(logFailure));

const limiter = (): RequestHandler => async (req, res, next) => {
  const { success } = await bindings.USER_LIMIT.limit({ key: `${res.locals.userId}:${req.method}:${req.route?.path}` });
  if (success) return next();
  res.status(429).json({ error: "Too many attempts. Wait a minute and try again." });
};

const mail: SendEmail = async (to, message) => {
  try {
    await bindings.EMAIL.send({ from: { email: setting("MAIL_FROM"), name: "2Rays Remit" }, to, replyTo: HELP, ...message });
  } catch (e) {
    logger.error({ err: e }, "Email send failed");
  }
};

const sender = setting("MAIL_FROM") ? mail : undefined;

const pool = requestPool(() => bindings.HYPERDRIVE.connectionString);

// Built on first use: Workers allow no timers or signing before a request arrives.
async function build() {
  const auth = await createAuth({ pool, background, mail: sender });
  return wire(pool, auth, { background, limiter, mail: sender });
}
let built: ReturnType<typeof build> | undefined;
const start = () => (built ??= build().catch((e) => { built = undefined; throw e; }));

const answer = (req: IncomingMessage, res: ServerResponse) => new Promise<void>((done) => {
  res.once("finish", done);
  res.once("close", done);
  start().then(
    ({ app }) => app(req, res),
    (e) => {
      logger.error({ err: e }, "Could not start");
      res.writeHead(500, { "content-type": "application/json" }).end('{"error":"Something went wrong."}');
    },
  );
});
createServer((req, res) => waitUntil(withConnections(() => answer(req, res)))).listen(3000);

export default {
  fetch: httpServerHandler({ port: 3000 }).fetch,
  async scheduled() {
    await withConnections(async () => {
      const { payouts, disputes, refunds } = await start();
      await payouts.retryStuck();
      if (new Date().getUTCMinutes() >= 2) return; // the rest once an hour
      await disputes.sync().catch(logFailure);
      await refunds.sync().catch(logFailure);
      await clearOld(pool);
    });
  },
};
