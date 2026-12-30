// Shared by the Node server and the Worker.
import type { Pool } from "pg";
import { createApp } from "./app.ts";
import type { createAuth } from "./auth/createAuth.ts";
import { makeGetUser } from "./auth/getUser.ts";
import { stripePayments } from "./clients/stripe.ts";
import { heldInTestMode, waychitClient } from "./clients/waychit.ts";
import { vault } from "./services/vault.ts";
import { env, requireEnv } from "./config/env.ts";
import type { Deps } from "./deps.ts";
import { runAfter } from "./services/background.ts";
import { disputeService } from "./services/disputes.ts";
import { logger } from "./services/logger.ts";
import { payoutService } from "./services/payout.ts";
import { notifyAdmins } from "./services/telegramNotify.ts";
import { mailFromEnv } from "./clients/cloudflareMail.ts";
import { makeNotify, type SendEmail } from "./services/notify.ts";

// Off until all three are set.
function telegramConfig() {
  const token = env("TELEGRAM_BOT_TOKEN"), secret = env("TELEGRAM_WEBHOOK_SECRET"), chatId = env("TELEGRAM_CHAT_ID");
  return token && secret && chatId ? { token, secret, chatId } : undefined;
}

export function wire(pool: Pool, auth: Awaited<ReturnType<typeof createAuth>>, extra: Pick<Deps, "background" | "limiter" | "perAddress" | "adminDir"> & { mail?: SendEmail } = {}) {
  const payments = stripePayments(requireEnv("STRIPE_SECRET_KEY"), requireEnv("STRIPE_WEBHOOK_SECRET"));
  const telegram = telegramConfig();
  const background = extra.background ?? runAfter;
  // In the background: a slow Telegram must never hold up money.
  const tell = telegram && ((text: string) => background(notifyAdmins(pool, telegram, text)));
  const mail = extra.mail ?? mailFromEnv();
  const notify = mail && makeNotify(pool, mail, background);
  const waychit = waychitClient(env("WAYCHIT_BASE_URL", "https://api.waychit.com"), requireEnv("WAYCHIT_API_KEY"));
  const testMode = /^[sr]k_test_/.test(requireEnv("STRIPE_SECRET_KEY"));
  const payouts = payoutService(pool, payments, testMode ? heldInTestMode(waychit) : waychit, logger, tell, notify, waychit);
  const disputes = disputeService(pool, payments, tell);
  const kycKey = env("KYC_KEY");
  const [api, web] = [env("BETTER_AUTH_URL"), env("WEB_ORIGIN")].map((url) => (url ? new URL(url).origin : ""));
  const app = createApp(
    {
      pool, payments, payouts, disputes, getUser: makeGetUser(auth), requirePhoneVerified: !!env("TWILIO_VERIFY_SERVICE_SID"),
      telegram, notify, tell, waychit,
      vault: kycKey ? vault(kycKey) : undefined,
      adminEmails: env("ADMIN_EMAILS").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
      adminDir: extra.adminDir,
      allowedOrigins: [api, web].filter(Boolean), adminOrigin: api,
      background: extra.background, limiter: extra.limiter, perAddress: extra.perAddress,
    },
    auth,
  );
  return { app, payouts, disputes };
}
