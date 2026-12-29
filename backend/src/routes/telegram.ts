import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import type { Pool } from "pg";
import { isTelegramAdmin } from "../repositories/telegramAdmins.ts";
import { runAfter, type Background } from "../services/background.ts";
import { logger } from "../services/logger.ts";
import { handleCommand } from "../services/telegramCommands.ts";
import type { Notify } from "../services/notify.ts";
import { sendTelegram } from "../services/telegramNotify.ts";

export type TelegramConfig = { token: string; secret: string; chatId: string };

// Telegram calls this URL. Only the owner chat and chats it has added can change anything; others get no reply.
export const telegramRoutes = (pool: Pool, config: TelegramConfig, background: Background = runAfter, notify?: Notify) =>
  Router().post("/telegram/webhook", async (req, res) => {
    const given = Buffer.from(req.header("x-telegram-bot-api-secret-token") ?? "");
    const wanted = Buffer.from(config.secret);
    if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return void res.sendStatus(404);
    res.sendStatus(200);

    background((async () => {
      const message = req.body?.message;
      const chatId = String(message?.chat?.id ?? "");
      if (!message?.text || !chatId) return;
      if (chatId !== config.chatId && !(await isTelegramAdmin(pool, chatId))) return;

      const reply = await handleCommand(pool, {
        text: message.text,
        fromName: message.from?.username ?? String(message.from?.id),
        chatId,
        ownerChatId: config.chatId,
      }, notify).catch((e) => {
        logger.error({ err: e }, "telegram command failed");
        return "Something went wrong. Nothing was changed.";
      });
      await sendTelegram(config.token, chatId, reply);
    })());
  });
