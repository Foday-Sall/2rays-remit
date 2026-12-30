import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import type { Pool } from "pg";
import { isTelegramAdmin } from "../repositories/telegramAdmins.ts";
import { runAfter, type Background } from "../services/system/background.ts";
import { logger } from "../services/system/logger.ts";
import { handleCommand } from "../services/telegram/commands.ts";
import type { Notify } from "../services/messages/notify.ts";
import { sendTelegram } from "../services/telegram/send.ts";

export type TelegramConfig = { token: string; secret: string; chatId: string };

// Only the owner's chat and chats it added can change anything. Others get no reply.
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

      const fromName = message.from?.username ?? String(message.from?.id);
      const reply = await handleCommand(pool, {
        text: message.text,
        fromName,
        chatId,
        ownerChatId: config.chatId,
      }, notify).catch((e) => {
        logger.error({ err: e }, "telegram command failed");
        return "Something went wrong. Nothing was changed.";
      });
      await sendTelegram(config.token, chatId, reply);
      if (chatId !== config.chatId && reply.startsWith("Done.")) await sendTelegram(config.token, config.chatId, `${fromName} changed a setting from Telegram\n${reply}`);
    })());
  });
