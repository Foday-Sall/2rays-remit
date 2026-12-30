// Also read by `npx auth migrate`.
import { mailFromEnv } from "../clients/cloudflareMail.ts";
import { pool } from "../db/pool.ts";
import { runAfter } from "../services/system/background.ts";
import { createAuth } from "./createAuth.ts";

export const auth = await createAuth({ pool, background: runAfter, mail: mailFromEnv() });
