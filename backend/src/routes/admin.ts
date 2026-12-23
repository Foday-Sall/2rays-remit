import { Router } from "express";
import type { Deps } from "../deps.ts";
import { requireAdminKey } from "../middleware/requireAdminKey.ts";
import { findTransfer, publicTransfer } from "../repositories/transfers.ts";

// Manual "send now" for a transfer stuck in PAID.
export const adminRoutes = ({ pool, payouts, adminKey }: Deps) =>
  Router().post("/admin/transfers/:id/send", requireAdminKey(adminKey), async (req, res) => {
    const t = await findTransfer(pool, String(req.params.id));
    if (!t || t.status !== "PAID") return void res.status(400).json({ error: "Only a paid transfer that has not been sent can be sent." });
    await payouts.send(t);
    res.json(publicTransfer((await findTransfer(pool, t.id))!));
  });
