import type { Pool } from "pg";
import { record } from "../../repositories/adminAudit.ts";
import { currentPricing } from "../../repositories/pricing.ts";
import { setPricing, type PricingField } from "../../repositories/pricingControl.ts";
import { makeQuote } from "../payments/quote.ts";
import { unlockByEmail } from "../../repositories/devices.ts";
import { securityMessages } from "../messages/emails.ts";
import type { Notify } from "../messages/notify.ts";
import { addTelegramAdmin, listTelegramAdmins, removeTelegramAdmin } from "../../repositories/telegramAdmins.ts";

type Setting = { field: PricingField; min: number; max: number; percent?: boolean };
// The ranges stop a typo like /rate 720 from going live.
const commands: Record<string, { label: string; example: string; settings: Setting[] }> = {
  "/rate": { label: "Exchange rate", example: "/rate 72", settings: [{ field: "rate", min: 1, max: 500 }] },
  "/fee": { label: "Our fee", example: "/fee 1", settings: [{ field: "feePercent", min: 0, max: 10, percent: true }] },
  "/stripe": { label: "Stripe cost", example: "/stripe 2.9 0.30", settings: [{ field: "stripePercent", min: 0, max: 10, percent: true }, { field: "stripeFlat", min: 0, max: 5 }] },
  "/payout": { label: "Waychit cost", example: "/payout 1.6", settings: [{ field: "payoutPercent", min: 0, max: 10, percent: true }] },
  "/limits": { label: "Limits", example: "/limits 5 1000", settings: [{ field: "minUsd", min: 1, max: 10000 }, { field: "maxUsd", min: 1, max: 10000 }] },
};

const help = [
  "2Rays controls",
  "/status - show the live rate, fees and limits",
  "/rate 72 - set the exchange rate (1 to 500)",
  "/fee 1 - set our fee in percent (0 to 10, 0 is allowed)",
  "/stripe 2.9 0.30 - what Stripe charges us: percent, then dollars",
  "/payout 1.6 - what Waychit charges us, in percent",
  "/limits 5 1000 - smallest and largest amount, in dollars",
  "/admins - list chats that can use these commands",
  "/unlock <email> - unlock a customer who lost their locked phone (owner only)",
  "/admin add <chat id> - let another chat use them (owner only)",
  "/admin remove <chat id> - take that access away (owner only)",
].join("\n");

export type Incoming = { text: string; fromName: string; chatId: string; ownerChatId: string };

export function parseCommand(text: string) {
  const [word, ...rest] = text.trim().split(/\s+/);
  return { name: word.toLowerCase().replace(/@\S+$/, ""), arg: rest.join(" ") };
}

const author = (msg: Incoming) => `${msg.fromName} on Telegram`;

async function statusText(pool: Pool) {
  const p = await currentPricing(pool);
  const percent = (fraction: number) => `${(fraction * 100).toFixed(2)}%`;
  const example = Math.min(Math.max(100, p.minUsd), p.maxUsd);
  const q = makeQuote(example, p);
  return [
    `Rate: ${p.rate} GMD per USD`,
    `Fee: ${percent(p.profitPct)}`,
    `Stripe cost: ${percent(p.stripePct)} + $${p.stripeFlatUsd.toFixed(2)}`,
    `Waychit cost: ${percent(p.payoutPct)}`,
    `Limits: $${p.minUsd} to $${p.maxUsd}`,
    `Example: send $${example}, customer pays $${(q.totalCents / 100).toFixed(2)}, family gets D ${q.receiveGmd}`,
  ].join("\n");
}

async function adminCommand(pool: Pool, msg: Incoming, arg: string) {
  if (msg.chatId !== msg.ownerChatId) return "Only the owner can add or remove admins.";
  const [action, id = ""] = arg.split(/\s+/);
  if (action === "add" && /^-?\d+$/.test(id)) {
    await addTelegramAdmin(pool, id, msg.fromName);
    await record(pool, author(msg), "telegram-add", id, `Chat ${id}`);
    return `Added chat ${id}. It can now change the rate and fee.`;
  }
  if (action === "remove" && /^-?\d+$/.test(id)) {
    if (id === msg.ownerChatId) return "The owner can't be removed.";
    if (!(await removeTelegramAdmin(pool, id))) return `Chat ${id} was not an admin.`;
    await record(pool, author(msg), "telegram-remove", id, `Chat ${id}`);
    return `Removed chat ${id}.`;
  }
  return "Use /admin add <chat id> or /admin remove <chat id>. Get a chat id from the bot's getUpdates.";
}

export async function handleCommand(pool: Pool, msg: Incoming, notify: Notify = () => {}): Promise<string> {
  const { name, arg } = parseCommand(msg.text);
  if (name === "/start" || name === "/help") return help;
  if (name === "/status") return statusText(pool);
  if (name === "/admins") return `Allowed chats:\n${[msg.ownerChatId, ...(await listTelegramAdmins(pool))].join("\n")}`;
  if (name === "/admin") return adminCommand(pool, msg, arg);
  if (name === "/unlock") {
    if (msg.chatId !== msg.ownerChatId) return "Only the owner can unlock an account.";
    const unlocked = await unlockByEmail(pool, arg.trim());
    if (!unlocked) return "No account has that email. Use /unlock name@example.com";
    await record(pool, author(msg), "unlock-device", unlocked);
    notify(unlocked, securityMessages.accountUnlocked());
    return "Unlocked. Be sure it was really them asking.";
  }
  const command = Object.hasOwn(commands, name) ? commands[name] : undefined;
  if (!command) return help;

  const { settings, label, example } = command;
  const typed = arg.split(/\s+/).filter(Boolean);
  const numbers = typed.map((text) => Number(text.replace(/[%$]/g, "")));
  const ok = numbers.length === settings.length && settings.every((s, i) => Number.isFinite(numbers[i]) && numbers[i] >= s.min && numbers[i] <= s.max);
  if (!ok) return `Give ${settings.map((s) => `a number from ${s.min} to ${s.max}`).join(", then ")}. Example: ${example}`;
  if (name === "/limits" && numbers[0] >= numbers[1]) return `The smallest amount must be below the largest. Example: ${example}`;

  const values = Object.fromEntries(settings.map((s, i) => [s.field, s.percent ? numbers[i] / 100 : numbers[i]]));
  await setPricing(pool, values, `telegram:${msg.fromName}`.slice(0, 100));
  await record(pool, author(msg), "rates", "pricing", `${label} is now ${typed.join(" ")}`);
  return `Done. ${label} is now ${typed.join(" ")}.\n\n${await statusText(pool)}`;
}
