import { Router, type Request } from "express";
import type { Deps } from "../deps.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { codeWait } from "../repositories/codeWait.ts";
import { countCodeTry, giveTryBack, saveCode, useCode } from "../repositories/pinCodes.ts";
import { allowSending, clearTries, countTry, maySend, pinDigits, removePin, savePin, secondsLocked } from "../repositories/pins.ts";
import { addSignIn } from "../repositories/signIns.ts";
import { signOutOthers, verifiedEmail } from "../repositories/users.ts";
import { allowCode } from "../services/security/codeLimit.ts";
import { pinCodeMessage, securityMessages } from "../services/messages/emails.ts";
import { hashCode, hashPin, isCode, matchPin, newCode } from "../services/security/pinHash.ts";
import { parseBody } from "../validation/parseBody.ts";
import { pinCheckInput, pinCodeInput, pinInput, pinLongerInput, pinResetInput } from "../validation/schemas.ts";

// Changing a PIN needs a sign-in from the last few minutes, so a stolen session cannot set its own.
const SIGN_IN_AGAIN = "For your security, log out and sign in again to change your PIN.";

export const pinRoutes = ({ pool, getUser, limiter: makeLimiter = makeUserLimiter, notify: send, tell }: Deps) => {
  const notify = send ?? (() => {});
  const limiter = makeLimiter();

  const rightCode = async (userId: string, code: string) => {
    const hash = await countCodeTry(pool, userId);
    if (!hash) return { ok: false as const, expired: true };
    if (!isCode(code, userId, hash)) return { ok: false as const };
    await giveTryBack(pool, userId);
    return { ok: true as const };
  };
  const rightPin = async (req: Request, userId: string, pin: string, sessionId?: string) => {
    const saved = await countTry(pool, userId);
    if (!saved) {
      const locked = await secondsLocked(pool, userId);
      return locked ? { ok: false, waitSeconds: locked.seconds } : { ok: false, missing: true };
    }
    const match = await matchPin(pin, saved), ok = match !== "no";
    if (match === "old") await savePin(pool, userId, await hashPin(pin), true);
    if (ok) await Promise.all([clearTries(pool, userId), allowSending(pool, userId, sessionId)]);
    if (!ok) await addSignIn(pool, { userId, method: "pin", ip: req.ip, userAgent: req.get("user-agent"), refused: "pin" });
    if (!ok && saved.fails % 5 === 0) notify(userId, securityMessages.pinLocked());
    return { ok };
  };
  // A new PIN usually means someone else knows the old one.
  const changed = async (userId: string, sessionId?: string) => {
    await signOutOthers(pool, userId, sessionId);
    notify(userId, securityMessages.pinChanged());
  };

  return Router()
    .use("/pin", requireSignIn({ getUser }))
    .get("/pin", async (_req, res) => {
      const digits = await pinDigits(pool, res.locals.userId);
      res.json({ set: !!digits, digits, approved: await maySend(pool, res.locals.userId, res.locals.sessionId) });
    })
    .put("/pin", limiter, async (req, res) => {
      const { pin } = parseBody(pinInput, req.body ?? {});
      const userId = res.locals.userId;
      const had = await pinDigits(pool, userId);
      if (!(await savePin(pool, userId, await hashPin(pin), res.locals.freshSignIn))) return void res.status(403).json({ error: SIGN_IN_AGAIN });
      if (had) await changed(userId, res.locals.sessionId);
      if (res.locals.freshSignIn) await allowSending(pool, userId, res.locals.sessionId);
      res.status(204).end();
    })
    .post("/pin/check", limiter, async (req, res) => {
      const { pin } = parseBody(pinCheckInput, req.body ?? {});
      res.json(await rightPin(req, res.locals.userId, pin, res.locals.sessionId));
    })
    // From 4 digits to 6. The old PIN stands in for a fresh sign-in, and only for a PIN that still has 4.
    .post("/pin/longer", limiter, async (req, res) => {
      const { old, pin } = parseBody(pinLongerInput, req.body ?? {});
      const userId = res.locals.userId;
      const digits = await pinDigits(pool, userId);
      if (digits === 6) return void res.json({ ok: false, digits });
      const result = await rightPin(req, userId, old, res.locals.sessionId);
      if (!result.ok) return void res.json({ ...result, digits });
      await savePin(pool, userId, await hashPin(pin), true);
      await allowSending(pool, userId, res.locals.sessionId);
      await changed(userId, res.locals.sessionId);
      res.json({ ok: true });
    })
    .post("/pin/code", limiter, async (_req, res) => {
      const userId = res.locals.userId;
      const email = await verifiedEmail(pool, userId);
      if (!send) return void res.status(503).json({ error: "Email is not available right now. Please try again later." });
      if (!email) return void res.status(400).json({ error: "This account has no email address. Log out and sign in again." });
      const sentTo = email.replace(/^(.)[^@]*/, "$1***");
      const tooSoon = async (error: string) => void res.status(429).json({ error, sentTo, waitSeconds: await codeWait(pool, userId, email) });
      // Asked first, so a second tap does not use up the hourly limit.
      if (await codeWait(pool, userId, email)) return tooSoon("A code was just sent. Check your email, or wait before asking for another.");
      if (!(await allowCode(pool, email, tell))) return tooSoon("Too many codes were asked for. Try again in an hour.");
      const code = newCode();
      if (!(await saveCode(pool, userId, hashCode(code, userId)))) return tooSoon("A code was just sent. Check your email, or wait before asking for another.");
      notify(userId, pinCodeMessage(code));
      res.json({ sentTo, waitSeconds: await codeWait(pool, userId, email) });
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
      if (!(await useCode(pool, userId, hashCode(code, userId)))) return void res.json({ ok: false, expired: true });
      await savePin(pool, userId, await hashPin(pin), true);
      await allowSending(pool, userId, res.locals.sessionId);
      await changed(userId, res.locals.sessionId);
      res.json({ ok: true });
    })
    .delete("/pin", async (_req, res) => {
      const userId = res.locals.userId;
      if (!res.locals.freshSignIn && (await pinDigits(pool, userId))) return void res.status(403).json({ error: SIGN_IN_AGAIN });
      if (await removePin(pool, userId)) notify(userId, securityMessages.pinReset());
      res.status(204).end();
    });
};
