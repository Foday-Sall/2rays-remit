import type { Transfer } from "../repositories/transfers.ts";

// The test site for now. Move both to 2raysremit.com when the web app lives there.
const LOGO = "https://api.2raysremit.com/login/email-logo.png";
const APP = "https://api.2raysremit.com/app";
const HELP = "info@2raysremit.com";

export type Message = { subject: string; text: string; html: string; repeats?: boolean };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const p = (body: string, style = "font-size:16px;color:#4a5070") => `<p style="margin:0 0 20px;line-height:1.6;${style}">${body}</p>`;

// code is shown large in place of the button.
function layout(subject: string, heading: string, lines: string[], button: string, footer: string, code = ""): Message {
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#ffffff;${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;text-align:left"><tr><td>
<img src="${LOGO}" width="66" height="66" alt="2Rays Remit" style="display:block;margin:0 0 24px -8px">
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.3;letter-spacing:-0.4px;color:#101938">${esc(heading)}</h1>
${lines.map((line) => p(esc(line))).join("\n")}
${code
  ? `<div style="background:#f4f6fb;border-radius:16px;padding:18px 0;text-align:center;font-size:34px;font-weight:700;letter-spacing:10px;color:#101938">${esc(code)}</div>`
  : `<a href="${APP}" style="display:inline-block;margin-top:4px;background:#101938;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:14px 28px;border-radius:999px">${esc(button)}</a>`}
<div style="border-top:1px solid #e8eaf2;margin:32px 0 18px"></div>
${p(esc(footer), "font-size:13px;color:#8a90ab")}
</td></tr></table></td></tr></table></body></html>`;
  const text = `${heading}\n\n${lines.join("\n\n")}\n\n${code || `${button}: ${APP}`}\n\n${footer}`;
  return { subject, html, text };
}

const NOT_YOU = `If this was not you, open 2Rays, reset your secret code and lock your account to your phone. Then write to ${HELP}.`;
// "repeats" marks an email that a user can trigger again and again.
const security = (heading: string, line: string) => ({ ...layout(heading, heading, [line], "Check your account", NOT_YOU), repeats: true });

export function welcomeMessage(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0]?.slice(0, 30) || "there";
  return layout("Welcome to 2Rays", `Welcome, ${first}`,
    ["Congratulations, your account is ready. You can now send money from the USA to family in The Gambia."],
    "Send money", "2Rays will never ask for your PIN. You got this because this address was used to create an account.");
}

export const securityMessages = {
  pinChanged: () => security("Your secret code was changed", "The 4-digit code that opens 2Rays was just changed, and your other devices were signed out."),
  pinReset: () => security("Your secret code was reset", "The old 4-digit code was removed so a new one can be chosen."),
  pinLocked: () => security("Wrong secret code, five times", "Someone entered a wrong code five times. It is paused for a short while."),
  newDevice: (device: string) => security("New sign-in to your account", `Your account was just opened on ${device}.`),
  deviceWaiting: (device: string) => security("A new phone is waiting", `${device} tried to open your locked account. To allow it, open Your connected devices on your locked phone and tap Approve.`),
  deviceApproved: (device: string) => security("You approved a new phone", `${device} can now open your account.`),
  accountLocked: (device: string) => security("Your account is locked to one phone", `Only ${device} can open it, unless you approve another.`),
  accountUnlocked: () => security("Your account was unlocked", "It can be opened on other phones again."),
  accountClosed: () => security("Your account was closed", "Your sign-in and personal details were deleted. Records of money you sent are kept as the law requires."),
};

const codeMessage = (heading: string, minutes: number, code: string) => layout("Your 2Rays code", heading,
  [`Type this code in 2Rays. It works for ${minutes} minutes.`], "", `If you did not ask for it, ignore this email and tell no one the code. 2Rays will never ask you for it. Questions? Write to ${HELP}.`, code);
export const pinCodeMessage = (code: string) => codeMessage("Choose a new secret code", 10, code);
export const signInCodeMessage = (code: string) => codeMessage("Sign in to 2Rays", 5, code);

export const kycMessages = {
  approved: () => layout("Your identity is verified", "You are verified", ["Your ID was checked and approved. You can send money now."], "Send money", `Questions? Write to ${HELP}.`),
  rejected: (reason: string) => layout("We could not verify your ID", "Please send your ID again", [`We could not approve it: ${reason}`, "Open 2Rays, go to Settings, then Verify your identity."], "Try again", `Questions? Write to ${HELP}.`),
};

export function transferMessage(kind: "paid" | "delivered" | "refunded", t: Transfer) {
  const usd = `$${(t.totalCents / 100).toFixed(2)}`;
  const to = t.recipientName || "your recipient";
  const gmd = `D ${t.receiveGmd.toLocaleString("en-US")}`;
  const ref = `Reference: 2R-${t.id.slice(0, 8).toUpperCase()}`;
  const [heading, line] = {
    paid: ["We have your payment", `You paid ${usd}. ${gmd} is on its way to ${to}. We will write again when it arrives.`],
    delivered: [`${gmd} delivered`, `${to} has received ${gmd}. You paid ${usd}.`],
    refunded: ["Your money was returned", `We could not deliver ${gmd} to ${to}, so ${usd} was refunded to your card. Banks can take a few days to show it.`],
  }[kind];
  return layout(heading, heading, [line, ref], "View transfer", `Questions? Write to ${HELP}.`);
}
