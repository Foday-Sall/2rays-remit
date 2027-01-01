// Shared by the Node server and the Worker.
import { cloudflareAccess } from "./clients/cloudflareAccess.ts";
import type { Pool } from "pg";
import { createApp } from "./app.ts";
import type { createAuth } from "./auth/createAuth.ts";
import { makeGetUser } from "./auth/getUser.ts";
import { stripePayments } from "./clients/stripe.ts";
import { waychitClient } from "./clients/waychit.ts";
import { vault } from "./services/security/vault.ts";
import { env, requireEnv, requireIdCheck } from "./config/env.ts";
import type { Deps } from "./deps.ts";
import { runAfter } from "./services/system/background.ts";
import { disputeService } from "./services/payments/disputes.ts";
import { refundService } from "./services/payments/refunds.ts";
import { logger } from "./services/system/logger.ts";
import { payoutService } from "./services/payouts/payout.ts";
import { adminAlert, telegramConfig } from "./services/telegram/send.ts";
import { mailFromEnv } from "./clients/cloudflareMail.ts";
import { makeNotify, type SendEmail } from "./services/messages/notify.ts";

export function wire(pool: Pool, auth: Awaited<ReturnType<typeof createAuth>>, extra: Pick<Deps, "background" | "limiter" | "perAddress" | "adminDir"> & { mail?: SendEmail } = {}) {
  const payments = stripePayments(requireEnv("STRIPE_SECRET_KEY"), requireEnv("STRIPE_WEBHOOK_SECRET"));
  const telegram = telegramConfig();
  const background = extra.background ?? runAfter;
  const tell = adminAlert(pool, background);
  const mail = extra.mail ?? mailFromEnv();
  const notify = mail && makeNotify(pool, mail, background);
  const waychit = waychitClient(env("WAYCHIT_BASE_URL", "https://api.waychit.com"), requireEnv("WAYCHIT_API_KEY"));
  const payouts = payoutService(pool, payments, waychit, logger, tell, notify);
  const disputes = disputeService(pool, payments, tell);
  const refunds = refundService(pool, payments, tell);
  const kycKey = env("KYC_KEY");
  requireIdCheck(requireEnv("STRIPE_SECRET_KEY"), kycKey);
  const [api, web, dashboard] = [env("BETTER_AUTH_URL"), env("WEB_ORIGIN"), env("ADMIN_ORIGIN")].map((url) => (url ? new URL(url).origin : ""));
  const [team, audience] = [env("CF_ACCESS_TEAM_DOMAIN"), env("CF_ACCESS_AUD")];
  // Half set would quietly fall back to the weaker sign-in.
  if (!team !== !audience) throw new Error("Set both CF_ACCESS_TEAM_DOMAIN and CF_ACCESS_AUD, or neither.");
  const app = createApp(
    {
      pool, payments, payouts, disputes, getUser: makeGetUser(auth), requirePhoneVerified: !!env("TWILIO_VERIFY_SERVICE_SID"),
      telegram, notify, mail, tell, waychit,
      vault: kycKey ? vault(kycKey) : undefined,
      adminEmails: env("ADMIN_EMAILS").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
      adminDir: extra.adminDir,
      allowedOrigins: [api, web, dashboard].filter(Boolean), adminOrigin: dashboard || api,
      access: team ? cloudflareAccess(team, audience) : undefined,
      background: extra.background, limiter: extra.limiter, perAddress: extra.perAddress,
    },
    auth,
  );
  return { app, payouts, disputes, refunds };
}
