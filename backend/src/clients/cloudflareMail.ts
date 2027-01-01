// For the Node server. The Worker sends through its own binding.
import { env } from "../config/env.ts";
import { HELP } from "../services/messages/layout.ts";
import type { SendEmail } from "../services/messages/notify.ts";
import { logger } from "../services/system/logger.ts";

export const cloudflareSender = (accountId: string, token: string, from: string): SendEmail => async (to, { subject, text, html }) => {
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ to, from: { address: from, name: "2Rays Remit" }, reply_to: HELP, subject, text, html }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) logger.error({ status: res.status }, "Email send failed");
  } catch (e) {
    logger.error({ reason: (e as Error).name }, "Email send failed");
  }
};

export function mailFromEnv() {
  const account = env("CLOUDFLARE_ACCOUNT_ID"), token = env("CLOUDFLARE_EMAIL_TOKEN");
  return account && token ? cloudflareSender(account, token, env("MAIL_FROM", "noreply@2raysremit.com")) : undefined;
}
