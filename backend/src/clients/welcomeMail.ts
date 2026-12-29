// The one-time hello to a new account, sent through Cloudflare Email Service.
import { env } from "../config/env.ts";

const LOGO = "https://api.2raysremit.com/login/email-logo.png";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function welcomeMessage(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0]?.slice(0, 30) || "there";
  const subject = "Welcome to 2Rays";
  const text = `Hi ${first},

Congratulations, your 2Rays account is ready.

You can now send money from the USA to The Gambia: to Wave, Afrimoney, QMoney, APS, Yonna or a Gambian bank. You see the price before you pay, and you can follow every transfer in the app.

Keep your PIN to yourself. 2Rays will never ask you for it by email or phone.

The 2Rays team`;
  const p = (body: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#3b4266">${body}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#f3f5fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">Your account is ready. Send your first transfer when you like.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#1434cb;padding:28px 32px">
<img src="${LOGO}" width="44" height="44" alt="2Rays Remit" style="display:block;border-radius:12px;background:#ffffff">
<h1 style="margin:20px 0 0;font-size:26px;line-height:1.3;color:#ffffff">Welcome, ${esc(first)}.</h1>
</td></tr>
<tr><td style="padding:28px 32px 12px">
${p("Congratulations, your 2Rays account is ready.")}
${p("You can now send money from the USA to The Gambia: to Wave, Afrimoney, QMoney, APS, Yonna or a Gambian bank. You see the price before you pay, and you can follow every transfer in the app.")}
${p("Keep your PIN to yourself. 2Rays will never ask you for it by email or phone.")}
${p("The 2Rays team")}
</td></tr></table>
<p style="margin:16px 0 0;font-size:12px;color:#8a90ab">You got this because this address was used to create a 2Rays account.</p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}

// Never throws: it runs after the sign-up has answered.
export const welcomeSender = (accountId: string, token: string, from: string) => async (to: string, name: string) => {
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ to, from: { address: from, name: "2Rays Remit" }, ...welcomeMessage(name) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.error("Welcome email failed", res.status);
  } catch (e) {
    console.error("Welcome email failed", (e as Error).name);
  }
};

// Off until both are set.
export function welcomeFromEnv() {
  const account = env("CLOUDFLARE_ACCOUNT_ID"), token = env("CLOUDFLARE_EMAIL_TOKEN");
  return account && token ? welcomeSender(account, token, env("WELCOME_FROM", "noreply@2raysremit.com")) : undefined;
}
