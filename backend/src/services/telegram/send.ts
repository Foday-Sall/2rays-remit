import type { Pool } from "pg";
import { env } from "../../config/env.ts";
import type { Background } from "../system/background.ts";
import { listTelegramAdmins } from "../../repositories/telegramAdmins.ts";
import type { Transfer } from "../../repositories/transfers.ts";
import { logger } from "../system/logger.ts";

export type Bot = { token: string; chatId: string };

export async function sendTelegram(token: string, chatId: string, text: string) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) logger.error({ status: res.status }, "Telegram refused a message");
  } catch {
    logger.error("Telegram could not be reached"); // the error itself can hold the bot token
  }
}

export async function notifyAdmins(pool: Pool, bot: Bot, text: string) {
  const chats = new Set([bot.chatId, ...(await listTelegramAdmins(pool))]);
  await Promise.all([...chats].map((id) => sendTelegram(bot.token, id, text)));
}

// Off until all three are set.
export function telegramConfig() {
  const token = env("TELEGRAM_BOT_TOKEN"), secret = env("TELEGRAM_WEBHOOK_SECRET"), chatId = env("TELEGRAM_CHAT_ID");
  return token && secret && chatId ? { token, secret, chatId } : undefined;
}

// In the background: a slow Telegram must never hold up money.
export function adminAlert(pool: Pool, background: Background) {
  const bot = telegramConfig();
  return bot && ((text: string) => background(notifyAdmins(pool, bot, text)));
}

export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;

// Full phone and account numbers stay out of the chat.
export function describe(t: Transfer) {
  const to = t.accountNumber ?? t.phoneNumber ?? "";
  return `${usd(t.totalCents)} paid, D ${t.receiveGmd} to ${t.bankName ?? t.channel} ...${to.slice(-3)}\nRef: 2R-${t.id.slice(0, 8).toUpperCase()}`;
}
