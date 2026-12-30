// The Cloudflare Worker: the same Express app, with Cloudflare's database, email, limits and timer.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env, waitUntil } from "cloudflare:workers";
import type { RequestHandler } from "express";
import { createAuth } from "./auth/createAuth.ts";
import { welcomeMessage } from "./services/emails.ts";
import type { SendEmail } from "./services/notify.ts";
import { env as setting } from "./config/env.ts";
import { requestPool, withConnections } from "./db/workerPool.ts";
import { clearOld } from "./services/clearOld.ts";
import { logFailure, type Background } from "./services/background.ts";
import { logger } from "./services/logger.ts";
import { wire } from "./wire.ts";

type Bindings = {
  HYPERDRIVE: { connectionString: string };
  EMAIL: { send(message: { from: { email: string; name: string }; to: string; subject: string; text: string; html?: string }): Promise<unknown> };
  USER_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
};
const bindings = env as unknown as Bindings;

const background: Background = (work) => waitUntil(work.catch(logFailure));

// Never throws, like the Resend sender it stands in for. The code itself is never logged.
async function sendMail(to: string, subject: string, text: string) {
  try {
    await bindings.EMAIL.send({ from: { email: setting("MAIL_FROM"), name: "2Rays" }, to, subject, text });
  } catch (e) {
    logger.error({ err: e }, "Email send failed");
  }
}

// Counted per signed-in user and route (requireSignIn runs first).
const limiter = (): RequestHandler => async (req, res, next) => {
  const { success } = await bindings.USER_LIMIT.limit({ key: `${res.locals.userId}:${req.method}:${req.route?.path}` });
  if (success) return next();
  res.status(429).json({ error: "Too many attempts. Wait a minute and try again." });
};

// On Workers the email goes through the binding, so no token is needed.
const mail: SendEmail = async (to, message) => {
  try {
    await bindings.EMAIL.send({ from: { email: setting("MAIL_FROM"), name: "2Rays Remit" }, to, ...message });
  } catch (e) {
    logger.error({ err: e }, "Email send failed");
  }
};

const pool = requestPool(() => bindings.HYPERDRIVE.connectionString);

// Built on first use: Workers allow no timers or signing before a request arrives.
async function build() {
  // Email sign-in stays off until Turnstile is set, or bots could send mail from your domain.
  const auth = await createAuth({ pool, background, sendMail: setting("TURNSTILE_SECRET_KEY") ? sendMail : undefined, welcome: setting("MAIL_FROM") ? (to, name) => mail(to, welcomeMessage(name)) : undefined });
  return wire(pool, auth, { background, limiter, mail: setting("MAIL_FROM") ? mail : undefined });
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
      const { payouts, disputes } = await start();
      await payouts.retryStuck();
      if (new Date().getUTCMinutes() >= 2) return; // the rest once an hour
      await disputes.sync().catch(logFailure);
      await clearOld(pool);
    });
  },
};
