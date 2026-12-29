// The one-time hello to a new account, sent through Cloudflare Email Service.
import { env } from "../config/env.ts";

// The test site for now: move both to 2raysremit.com when the web app lives there.
const LOGO = "https://api.2raysremit.com/login/email-logo.png";
const APP = "https://api.2raysremit.com/app";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function welcomeMessage(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0]?.slice(0, 30) || "there";
  const subject = "Welcome to 2Rays";
  const text = `Hi ${first},

Congratulations, your account is ready. You can now send money from the USA to family in The Gambia.

Send money: ${APP}

2Rays will never ask for your PIN.`;
  const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const p = (body: string, style = "font-size:16px;color:#4a5070") => `<p style="margin:0 0 24px;line-height:1.6;${style}">${body}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#ffffff;${font}">
<div style="display:none;max-height:0;overflow:hidden">Your account is ready.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;text-align:left"><tr><td>
<img src="${LOGO}" width="66" height="66" alt="2Rays Remit" style="display:block;margin:0 0 28px -8px">
<h1 style="margin:0 0 12px;font-size:28px;line-height:1.25;letter-spacing:-0.5px;color:#101938">Welcome, ${esc(first)}</h1>
${p("Congratulations, your account is ready. You can now send money from the USA to family in The Gambia.")}
<a href="${APP}" style="display:inline-block;background:#101938;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:14px 28px;border-radius:999px">Send money</a>
<div style="border-top:1px solid #e8eaf2;margin:36px 0 20px"></div>
${p("2Rays will never ask for your PIN.<br>You got this because this address was used to create an account.", "font-size:13px;color:#8a90ab")}
</td></tr></table></td></tr></table></body></html>`;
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
