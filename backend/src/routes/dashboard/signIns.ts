import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { BadRequest } from "../../errors.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { after, afterMatching, like } from "../../repositories/adminSearch.ts";
import { openSessions, whatPeopleUse } from "../../repositories/openSessions.ts";
import { ban, countAccounts, endSessions, latestSignIns, listAccounts, oneAccount, unban } from "../../repositories/signIns.ts";
import { parseBody } from "../../validation/parseBody.ts";
import { endSessionInput, reasonInput } from "../../validation/schemas.ts";

// Who signed up, who is signed in, and who may not come in.
export function signInRoutes({ pool, adminEmails = [], tell = () => {} }: Deps) {
  const router = Router();

  router.get("/signins", async (req, res) => void res.json(await listAccounts(pool, String(req.query.only ?? ""), like(req.query.q), after(req.query.after))));
  router.get("/signins/counts", async (_req, res) => void res.json(await countAccounts(pool)));
  router.get("/signins/use", async (_req, res) => void res.json(await whatPeopleUse(pool)));
  router.get("/signins/sessions", async (req, res) => void res.json(await openSessions(pool, after(req.query.after))));
  router.get("/signins/latest", async (req, res) => void res.json(await latestSignIns(pool, afterMatching(req.query.after, /^\d{1,18}$/), req.query.refused === "1")));

  router.use("/signins/people/:userId", async (req, res, next) => {
    res.locals.person = await oneAccount(pool, req.params.userId);
    if (!res.locals.person) return void res.status(404).json({ error: "Not found." });
    next();
  });
  router.get("/signins/people/:userId", (_req, res) => void res.json(res.locals.person));

  router.post("/signins/people/:userId/ban", async (req, res) => {
    const { reason } = parseBody(reasonInput, req.body ?? {});
    if (adminEmails.includes(String(res.locals.person.email).toLowerCase())) throw new BadRequest("An admin cannot be banned.");
    await ban(pool, req.params.userId, reason);
    await audit(pool, res, "ban", req.params.userId, reason);
    tell(`A customer was banned from signing in by ${res.locals.admin}`);
    res.json({ ok: true });
  });

  router.post("/signins/people/:userId/unban", async (req, res) => {
    await unban(pool, req.params.userId);
    await audit(pool, res, "unban", req.params.userId);
    tell(`A customer may sign in again, changed by ${res.locals.admin}`);
    res.json({ ok: true });
  });

  router.post("/signins/people/:userId/sign-out", async (req, res) => {
    const { sessionId = null } = parseBody(endSessionInput, req.body ?? {});
    const ended = await endSessions(pool, req.params.userId, sessionId);
    if (ended) await audit(pool, res, "end-sessions", req.params.userId, sessionId ? "one device" : "every device");
    res.json({ ended });
  });

  return router;
}
