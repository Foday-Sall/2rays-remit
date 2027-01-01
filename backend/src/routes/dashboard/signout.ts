import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { audit } from "../../repositories/adminAudit.ts";
import { signOutAdmin } from "../../repositories/adminSignouts.ts";

export const signoutRoutes = ({ pool }: Deps) =>
  Router().post("/sign-out", async (_req, res) => {
    await signOutAdmin(pool, res.locals.admin);
    await audit(pool, res, "sign-out", res.locals.admin);
    res.json({ ok: true });
  });
