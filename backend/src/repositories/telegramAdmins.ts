import type { Pool } from "pg";

export async function isTelegramAdmin(pool: Pool, chatId: string) {
  const { rows } = await pool.query("select 1 from telegram_admins where chat_id = $1", [chatId]);
  return rows.length > 0;
}

export async function listTelegramAdmins(pool: Pool) {
  const { rows } = await pool.query("select chat_id from telegram_admins order by added_at");
  return rows.map((r) => r.chat_id as string);
}

export async function addTelegramAdmin(pool: Pool, chatId: string, addedBy: string) {
  await pool.query("insert into telegram_admins (chat_id, added_by) values ($1, $2) on conflict do nothing", [chatId, addedBy]);
}

export async function removeTelegramAdmin(pool: Pool, chatId: string) {
  const { rowCount } = await pool.query("delete from telegram_admins where chat_id = $1", [chatId]);
  return (rowCount ?? 0) > 0;
}
