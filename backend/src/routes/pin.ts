import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Router } from "express";
import { env } from "../config/env.ts";
import type { Deps } from "../deps.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { allowCode } from "../services/codeLimit.ts";
import { pinCodeMessage, securityMessages } from "../services/emails.ts";
import { parseBody } from "../validation/parseBody.ts";
import { pinCodeInput, pinInput, pinResetInput } from "../validation/schemas.ts";

// Changing a PIN needs a sign-in from the last few minutes, so a stolen session cannot set its own.
const SIGN_IN_AGAIN = "For your security, log out and sign in again to change your PIN.";

const derive = promisify(scrypt) as (password: Buffer, salt: string, length: number) => Promise<Buffer>;
// 4 digits are quick to guess, so the server secret is mixed in: a stolen database alone is not enough.
const hashPin = (pin: string, salt: string) => derive(createHmac("sha256", env("BETTER_AUTH_SECRET")).update(pin).digest(), salt, 32);

const hashCode = (code: string, userId: string) => createHmac("sha256", env("BETTER_AUTH_SECRET")).update(`pin-code:${userId}:${code}`).digest("hex");
const CODE_TRIES = 5;

export const pinRoutes = ({ pool, getUser, limiter: makeLimiter = makeUserLimiter, notify: send, tell }: Deps) => {
  const notify = send ?? (() => {});
  const limiter = makeLimiter();
  // Counted before comparing, so many requests at once cannot get extra tries.
  const rightCode = async (userId: string, code: string) => {
    const { rows } = await pool.query("update pin_codes set tries = tries + 1 where user_id = $1 and expires_at > now() and tries < $2 returning code_hash", [userId, CODE_TRIES]);
    if (!rows[0]) return { ok: false as const, expired: true };
    if (!timingSafeEqual(Buffer.from(hashCode(code, userId), "hex"), Buffer.from(rows[0].code_hash, "hex"))) return { ok: false as const };
    await pool.query("update pin_codes set tries = tries - 1 where user_id = $1", [userId]);
    return { ok: true as const };
  };
  // A new code usually means someone else knows the old one.
  const signOutOthers = (userId: string, sessionId = "") => pool.query('delete from "session" where "userId" = $1 and id <> $2', [userId, sessionId]);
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
      if (had) {
        await signOutOthers(res.locals.userId, res.locals.sessionId);
        notify(res.locals.userId, securityMessages.pinChanged());
      }
      res.status(204).end();
    })
    .post("/pin/check", limiter, async (req, res) => {
      const { pin } = parseBody(pinInput, req.body ?? {});
      // Counted before checking, so many requests at once cannot skip the lock.
      // Every 5th wrong try locks: 30s, 60s, 120s, up to 15 minutes.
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
    .post("/pin/code", limiter, async (_req, res) => {
      const userId = res.locals.userId;
      const { rows } = await pool.query('select email from "user" where id = $1 and "emailVerified"', [userId]);
      if (!send) return void res.status(503).json({ error: "Email is not available right now. Please try again later." });
      if (!rows[0]) return void res.status(400).json({ error: "This account has no email address. Log out and sign in again." });
      if (!(await allowCode(pool, rows[0].email, tell))) return void res.status(429).json({ error: "Too many codes were asked for. Try again in an hour." });
      const code = String(randomInt(1_000_000)).padStart(6, "0");
      // One a minute and five an hour, so nobody can flood an inbox or keep guessing with new codes.
      const saved = await pool.query(
        `insert into pin_codes (user_id, code_hash, expires_at) values ($1, $2, now() + interval '10 minutes')
         on conflict (user_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0, sent_at = now(),
           window_start = case when pin_codes.window_start < now() - interval '1 hour' then now() else pin_codes.window_start end,
           sends = case when pin_codes.window_start < now() - interval '1 hour' then 1 else pin_codes.sends + 1 end
         where pin_codes.sent_at < now() - interval '60 seconds' and (pin_codes.window_start < now() - interval '1 hour' or pin_codes.sends < 5)`,
        [userId, hashCode(code, userId)],
      );
      if (!saved.rowCount) return void res.status(429).json({ error: "A code was just sent. Check your email, or wait before asking for another." });
      notify(userId, pinCodeMessage(code));
      res.json({ sentTo: rows[0].email.replace(/^(.)[^@]*/, "$1***") });
    })
    .post("/pin/code/check", limiter, async (req, res) => {
      const { code } = parseBody(pinCodeInput, req.body ?? {});
      res.json(await rightCode(res.locals.userId, code));
    })
    .post("/pin/reset", limiter, async (req, res) => {
      const { code, pin } = parseBody(pinResetInput, req.body ?? {});
      const userId = res.locals.userId;
      const result = await rightCode(userId, code);
      if (!result.ok) return void res.json(result);
      // Used once: a second request with the same code finds nothing.
      const used = await pool.query("delete from pin_codes where user_id = $1 and code_hash = $2", [userId, hashCode(code, userId)]);
      if (!used.rowCount) return void res.json({ ok: false, expired: true });
      const salt = randomBytes(16).toString("hex");
      await pool.query(
        "insert into user_pins (user_id, salt, pin_hash) values ($1, $2, $3) on conflict (user_id) do update set salt = $2, pin_hash = $3, fails = 0, locked_until = null",
        [userId, salt, (await hashPin(pin, salt)).toString("hex")],
      );
      await signOutOthers(userId, res.locals.sessionId);
      notify(userId, securityMessages.pinChanged());
      res.json({ ok: true });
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
