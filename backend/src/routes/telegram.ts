import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import type { Pool } from "pg";
import { isTelegramAdmin } from "../repositories/telegramAdmins.ts";
import { logger } from "../services/logger.ts";
import { handleCommand } from "../services/telegramCommands.ts";

export type TelegramConfig = { token: string; secret: string; chatId: string };

// Telegram calls this URL. Only the owner chat and chats it has added can change anything; others get no reply.
export const telegramRoutes = (pool: Pool, config: TelegramConfig) =>
  Router().post("/telegram/webhook", async (req, res) => {
    const given = Buffer.from(req.header("x-telegram-bot-api-secret-token") ?? "");
    const wanted = Buffer.from(config.secret);
    if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return void res.sendStatus(404);
    res.sendStatus(200);

    const message = req.body?.message;
    const chatId = String(message?.chat?.id ?? "");
    if (!message?.text || !chatId) return;
    if (chatId !== config.chatId && !(await isTelegramAdmin(pool, chatId))) return;

    const reply = await handleCommand(pool, {
      text: message.text,
      fromName: message.from?.username ?? String(message.from?.id),
      chatId,
      ownerChatId: config.chatId,
    }).catch((e) => {
      logger.error({ err: e }, "telegram command failed");
      return "Something went wrong. Nothing was changed.";
    });
    await fetch(`https://api.telegram.org/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: reply }),
      signal: AbortSignal.timeout(10000),
    }).catch((e) => logger.error({ err: e }, "telegram reply failed"));
  });
