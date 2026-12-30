import type { Pool } from "pg";
import { logFailure, type Background } from "../system/background.ts";
import { allowAlert } from "../security/codeLimit.ts";
import type { Message } from "./emails.ts";

export type SendEmail = (to: string, message: Message) => Promise<void>;
export type Notify = (userId: string, message: Message) => void;

// Only to a verified address. Nothing waits for it, and it never throws.
export const makeNotify = (pool: Pool, send: SendEmail, background: Background): Notify => (userId, message) =>
  background((async () => {
    const { rows } = await pool.query('select email from "user" where id = $1 and "emailVerified"', [userId]);
    if (rows[0] && (!message.repeats || (await allowAlert(pool, rows[0].email, message.subject)))) await send(rows[0].email, message);
  })().catch(logFailure));
