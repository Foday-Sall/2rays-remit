import { auth } from "./auth/auth.ts";
import { getUser } from "./auth/getUser.ts";
import { createApp } from "./app.ts";
import { stripePayments } from "./clients/stripe.ts";
import { waychitClient } from "./clients/waychit.ts";
import { env, requireEnv } from "./config/env.ts";
import { migrate } from "./db/migrate.ts";
import { pool } from "./db/pool.ts";
import { payoutService } from "./services/payout.ts";
import { logger } from "./services/logger.ts";
import { startRetryJob } from "./services/retryJob.ts";

await migrate(pool);

// Off until all three are set. The bot token and webhook secret live only in the server's environment.
function telegramConfig() {
  const token = env("TELEGRAM_BOT_TOKEN"), secret = env("TELEGRAM_WEBHOOK_SECRET"), chatId = env("TELEGRAM_CHAT_ID");
  return token && secret && chatId ? { token, secret, chatId } : undefined;
}

const payments = stripePayments(requireEnv("STRIPE_SECRET_KEY"), requireEnv("STRIPE_WEBHOOK_SECRET"));
const payouts = payoutService(pool, payments, waychitClient(env("WAYCHIT_BASE_URL", "https://api.waychit.com"), requireEnv("WAYCHIT_API_KEY")));

const app = createApp(
  { pool, payments, payouts, getUser, requirePhoneVerified: !!env("TWILIO_VERIFY_SERVICE_SID"), adminKey: env("ADMIN_API_KEY"), telegram: telegramConfig() },
  auth,
);

startRetryJob(pool, payouts);
const port = Number(env("PORT", "3000"));
// Only Caddy on this machine may connect: a direct visitor could fake the IP address the rate limits trust.
app.listen(port, env("HOST", "127.0.0.1"), () => logger.info({ port }, "2Rays backend listening"));
