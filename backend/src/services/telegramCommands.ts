import type { Pool } from "pg";
import { currentPricing } from "../repositories/pricing.ts";
import { setPricingField, type PricingField } from "../repositories/pricingControl.ts";
import { addTelegramAdmin, listTelegramAdmins, removeTelegramAdmin } from "../repositories/telegramAdmins.ts";

// Ranges stop a typo like "/rate 720" or "/fee 15" from going live. A fee of 0 is allowed.
const limits: Record<PricingField, { min: number; max: number; label: string }> = {
  rate: { min: 1, max: 500, label: "rate (dalasi per dollar)" },
  feePercent: { min: 0, max: 10, label: "fee" },
};

const help = [
  "2Rays controls",
  "/status - show the live rate and fee",
  "/rate 72 - set the exchange rate (1 to 500)",
  "/fee 1 - set our fee in percent (0 to 10, 0 is allowed)",
  "/admins - list chats that can use these commands",
  "/admin add <chat id> - let another chat use them (owner only)",
  "/admin remove <chat id> - take that access away (owner only)",
].join("\n");

export type Incoming = { text: string; fromName: string; chatId: string; ownerChatId: string };

export function parseCommand(text: string) {
  const [word, ...rest] = text.trim().split(/\s+/);
  return { name: word.toLowerCase().replace(/@\S+$/, ""), arg: rest.join(" ") };
}

async function statusText(pool: Pool) {
  const p = await currentPricing(pool);
  return `Rate: ${p.rate} GMD per USD\nFee: ${(p.profitPct * 100).toFixed(2)}%\nLimits: $${p.minUsd} to $${p.maxUsd}`;
}

async function adminCommand(pool: Pool, msg: Incoming, arg: string) {
  if (msg.chatId !== msg.ownerChatId) return "Only the owner can add or remove admins.";
  const [action, id = ""] = arg.split(/\s+/);
  if (action === "add" && /^-?\d+$/.test(id)) {
    await addTelegramAdmin(pool, id, msg.fromName);
    return `Added chat ${id}. It can now change the rate and fee.`;
  }
  if (action === "remove" && /^-?\d+$/.test(id)) {
    if (id === msg.ownerChatId) return "The owner can't be removed.";
    return (await removeTelegramAdmin(pool, id)) ? `Removed chat ${id}.` : `Chat ${id} was not an admin.`;
  }
  return "Use /admin add <chat id> or /admin remove <chat id>. Get a chat id from the bot's getUpdates.";
}

export async function handleCommand(pool: Pool, msg: Incoming): Promise<string> {
  const { name, arg } = parseCommand(msg.text);
  if (name === "/start" || name === "/help") return help;
  if (name === "/status") return statusText(pool);
  if (name === "/admins") return `Allowed chats:\n${[msg.ownerChatId, ...(await listTelegramAdmins(pool))].join("\n")}`;
  if (name === "/admin") return adminCommand(pool, msg, arg);
  if (name !== "/rate" && name !== "/fee") return help;

  const field: PricingField = name === "/rate" ? "rate" : "feePercent";
  const { min, max, label } = limits[field];
  const value = Number(arg);
  if (arg === "" || !Number.isFinite(value) || value < min || value > max) {
    return `Give a number from ${min} to ${max} for the ${label}. Example: ${name} ${min === 0 ? "1" : "72"}`;
  }
  // Fee is typed as percent and stored as a fraction, like the other settings.
  await setPricingField(pool, field, field === "feePercent" ? value / 100 : value, `telegram:${msg.fromName}`.slice(0, 100));
  return `Done. ${label} is now ${value}${field === "feePercent" ? "%" : ""}.\n\n${await statusText(pool)}`;
}
