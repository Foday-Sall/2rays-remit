// The Node server's sign-in setup. Also what `npx auth migrate` reads.
import { sendMail } from "../clients/resend.ts";
import { mailFromEnv } from "../clients/cloudflareMail.ts";
import { welcomeMessage } from "../services/emails.ts";
import { env } from "../config/env.ts";
import { pool } from "../db/pool.ts";
import { runAfter } from "../services/background.ts";
import { createAuth } from "./createAuth.ts";

const mail = mailFromEnv();

export const auth = await createAuth({ pool, background: runAfter, sendMail: env("RESEND_API_KEY") ? sendMail : undefined, welcome: mail && ((to, name) => mail(to, welcomeMessage(name))) });
