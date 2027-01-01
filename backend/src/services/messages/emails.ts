import type { Transfer } from "../../repositories/transfers.ts";
import { HELP, layout, type Message } from "./layout.ts";

export type { Message };

const QUESTIONS = `Questions? Write to ${HELP}.`;
const NOT_YOU = `If this was not you, open 2Rays, reset your secret code and lock your account to your phone. Then write to ${HELP}.`;
// "repeats" marks an email that a user can trigger again and again.
const security = (art: "lock" | "phone" | "closed", heading: string, line: string, button: string | undefined = "Open 2Rays") =>
  ({ ...layout({ subject: heading, art, heading, lines: [line], button, footer: NOT_YOU }), repeats: true });

export function welcomeMessage(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0]?.slice(0, 30) || "there";
  return layout({
    subject: "Welcome to 2Rays Remit", art: "welcome", heading: `Welcome, ${first}`, button: "Open 2Rays",
    lines: ["Your account is ready. We will email you when a transfer is paid and when it arrives."],
    footer: "2Rays will never ask for your PIN. You got this because this address was used to create an account.",
  });
}

export const securityMessages = {
  pinChanged: () => security("lock", "Your secret code was changed", "The 4-digit code that opens 2Rays was just changed, and your other devices were signed out."),
  pinReset: () => security("lock", "Your secret code was reset", "The old 4-digit code was removed so a new one can be chosen."),
  pinLocked: () => security("lock", "Wrong secret code, five times", "Someone entered a wrong code five times. It is paused for a short while."),
  newDevice: (device: string) => security("phone", "New sign-in to your account", `Your account was just opened on ${device}.`),
  deviceWaiting: (device: string) => security("phone", "A new phone is waiting", `${device} tried to open your locked account. To allow it, open Your connected devices on your locked phone and tap Approve.`),
  deviceApproved: (device: string) => security("phone", "You approved a new phone", `${device} can now open your account.`),
  accountLocked: (device: string) => security("lock", "Your account is locked to one phone", `Only ${device} can open it, unless you approve another.`),
  accountUnlocked: () => security("lock", "Your account was unlocked", "It can be opened on other phones again."),
  accountClosed: () => ({
    ...layout({
      subject: "Your account was closed", art: "closed", heading: "Your account was closed",
      lines: ["Your sign-in and personal details were deleted. Records of money you sent are kept as the law requires."],
      footer: `If this was not you, write to ${HELP} right away.`,
    }), repeats: true,
  }),
};

const codeMessage = (heading: string, minutes: number, code: string) => layout({
  subject: "Your 2Rays code", art: "code", heading, code, lines: [`Type this code in 2Rays. It expires in ${minutes}\u00a0minutes.`],
  footer: `If you did not ask for it, you can safely ignore this email. Never give the code to anyone, 2Rays will not ask for it. ${QUESTIONS}`,
});
export const pinCodeMessage = (code: string) => codeMessage("Choose a new secret code", 10, code);
export const signInCodeMessage = (code: string) => codeMessage("Sign in to 2Rays", 5, code);

export const kycMessages = {
  approved: () => layout({ subject: "Your identity is verified", art: "id", heading: "You are verified", lines: ["Your ID was checked and approved. You can send money now."], button: "Send money", footer: QUESTIONS }),
  rejected: (reason: string) => layout({
    subject: "We could not verify your ID", art: "id", heading: "Please send your ID again", button: "Try again", footer: QUESTIONS,
    lines: [`We could not approve it: ${reason}`, "Open 2Rays, go to Settings, then Verify your identity."],
  }),
};

export function transferMessage(kind: "paid" | "delivered" | "refunded", t: Transfer) {
  const usd = `$${(t.totalCents / 100).toFixed(2)}`;
  const to = t.recipientName || "your recipient";
  const gmd = `D ${t.receiveGmd.toLocaleString("en-US")}`;
  const [heading, line] = {
    paid: [`${gmd} is on its way`, `We have your payment and are sending the money to ${to}. We will email you when it arrives.`],
    delivered: [`${gmd} delivered`, `The money has reached ${to}.`],
    refunded: ["Your money was returned", `We could not deliver ${gmd} to ${to}, so your card was refunded. Banks can take a few days to show it.`],
  }[kind];
  const rows: [string, string][] = [[kind === "refunded" ? "Refunded" : "You paid", usd], [kind === "refunded" ? "Was going to" : "Sent to", to], ["Reference", `2R-${t.id.slice(0, 8).toUpperCase()}`]];
  return layout({ subject: heading, art: kind, heading, lines: [line], rows, button: "View transfer", footer: QUESTIONS });
}
