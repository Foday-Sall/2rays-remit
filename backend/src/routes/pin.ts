import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Router } from "express";
import { env } from "../config/env.ts";
import type { Deps } from "../deps.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { securityMessages } from "../services/emails.ts";
import { parseBody } from "../validation/parseBody.ts";
import { pinInput } from "../validation/schemas.ts";

// Replacing or removing a PIN needs a sign-in from the last few minutes, so a taken session cannot set its own.
const SIGN_IN_AGAIN = "For your security, log out and sign in again to change your PIN.";

const derive = promisify(scrypt) as (password: Buffer, salt: string, length: number) => Promise<Buffer>;
// 4 digits are quick to guess, so the server secret is mixed in: a stolen database alone is not enough.
const hashPin = (pin: string, salt: string) => derive(createHmac("sha256", env("BETTER_AUTH_SECRET")).update(pin).digest(), salt, 32);

export const pinRoutes = ({ pool, getUser, limiter: makeLimiter = makeUserLimiter, notify = () => {} }: Deps) => {
  // Hashing a PIN is slow on purpose, so nobody may ask for it endlessly.
  const limiter = makeLimiter();
  return Router()
    .use("/pin", requireSignIn({ getUser }))
    .get("/pin", async (_req, res) => {
      const { rowCount } = await pool.query("select 1 from user_pins where user_id = $1", [res.locals.userId]);
      res.json({ set: !!rowCount });
    })
    .put("/pin", limiter, async (req, res) => {
      const { pin } = parseBody(pinInput, req.body ?? {});
      const salt = randomBytes(16).toString("hex");
      const had = (await pool.query("select 1 from user_pins where user_id = $1", [res.locals.userId])).rowCount;
      const saved = await pool.query(
        "insert into user_pins (user_id, salt, pin_hash) values ($1, $2, $3) on conflict (user_id) do update set salt = $2, pin_hash = $3, fails = 0, locked_until = null where $4::boolean",
        [res.locals.userId, salt, (await hashPin(pin, salt)).toString("hex"), res.locals.freshSignIn],
      );
      if (!saved.rowCount) return void res.status(403).json({ error: SIGN_IN_AGAIN });
      if (had) notify(res.locals.userId, securityMessages.pinChanged());
      res.status(204).end();
    })
    .post("/pin/check", limiter, async (req, res) => {
      const { pin } = parseBody(pinInput, req.body ?? {});
      // The try is counted before checking, so many requests at once cannot skip the lock.
      // Every 5th wrong try locks: 30s, 60s, 120s ... up to 15 minutes.
      const { rows } = await pool.query(
        `update user_pins set fails = fails + 1,
           locked_until = case when (fails + 1) % 5 = 0 then now() + make_interval(secs => least(30 * power(2, least((fails + 1) / 5 - 1, 10)), 900)) end
         where user_id = $1 and (locked_until is null or locked_until <= now())
         returning salt, pin_hash, fails`,
        [res.locals.userId],
      );
      if (!rows[0]) {
        const locked = await pool.query("select ceil(extract(epoch from locked_until - now()))::int as seconds from user_pins where user_id = $1", [res.locals.userId]);
        return void res.json(locked.rows[0] ? { ok: false, waitSeconds: locked.rows[0].seconds } : { ok: false, missing: true });
      }
      const ok = timingSafeEqual(await hashPin(pin, rows[0].salt), Buffer.from(rows[0].pin_hash, "hex"));
      if (ok) await pool.query("update user_pins set fails = 0, locked_until = null where user_id = $1", [res.locals.userId]);
      if (!ok && rows[0].fails % 5 === 0) notify(res.locals.userId, securityMessages.pinLocked());
      res.json({ ok });
    })
    .delete("/pin", async (_req, res) => {
      if (!res.locals.freshSignIn) {
        const { rowCount } = await pool.query("select 1 from user_pins where user_id = $1", [res.locals.userId]);
        if (rowCount) return void res.status(403).json({ error: SIGN_IN_AGAIN });
      }
      const gone = await pool.query("delete from user_pins where user_id = $1", [res.locals.userId]);
      if (gone.rowCount) notify(res.locals.userId, securityMessages.pinReset());
      res.status(204).end();
    });
};
