// Sends through Cloudflare Email Service from the Node server. The Worker uses its binding instead.
import { env } from "../config/env.ts";
import type { SendEmail } from "../services/notify.ts";

export const cloudflareSender = (accountId: string, token: string, from: string): SendEmail => async (to, message) => {
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ to, from: { address: from, name: "2Rays Remit" }, ...message }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.error("Email send failed", res.status);
  } catch (e) {
    console.error("Email send failed", (e as Error).name);
  }
};

// Off until both are set.
export function mailFromEnv() {
  const account = env("CLOUDFLARE_ACCOUNT_ID"), token = env("CLOUDFLARE_EMAIL_TOKEN");
  return account && token ? cloudflareSender(account, token, env("MAIL_FROM", "noreply@2raysremit.com")) : undefined;
}
