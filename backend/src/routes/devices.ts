import { Router } from "express";
import type { Deps } from "../deps.ts";
import { deviceOf } from "../middleware/deviceGate.ts";
import { makeUserLimiter } from "../middleware/rateLimit.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { signOutOthers } from "../repositories/users.ts";
import { securityMessages } from "../services/messages/emails.ts";
import { approveDevice, isNewcomer, listDevices, lockHolder, lockTo, seeDevice, unlock } from "../repositories/devices.ts";

const NOT_HERE = "Only the phone this account is locked to can do that.";

export const deviceRoutes = ({ pool, getUser, notify = () => {}, limiter: makeLimiter = makeUserLimiter }: Deps) => {
  const limiter = makeLimiter(); // each change sends an email
  const view = async (userId: string, deviceId: string) => {
    const holder = await lockHolder(pool, userId);
    const all = await listDevices(pool, userId);
    const me = all.find((d) => d.device_id === deviceId);
    // A device that was never approved is told nothing about the others.
    const trusted = !holder || !!me?.approved;
    return {
      locked: !!holder,
      lockedHere: holder === deviceId,
      devices: all.filter((d) => trusted || d.device_id === deviceId)
        .map((d) => ({ ref: d.ref, name: d.name, approved: d.approved, current: d.device_id === deviceId })),
    };
  };

  return Router()
    .use("/devices", requireSignIn({ getUser }))
    .get("/devices", async (req, res) => {
      const { id, name } = deviceOf(req);
      if (id) {
        const { trusted, added } = await seeDevice(pool, res.locals.userId, id, name);
        if (added) notify(res.locals.userId, trusted ? securityMessages.newDevice(name) : securityMessages.deviceWaiting(name));
      }
      res.json(await view(res.locals.userId, id));
    })
    .put("/devices/lock", limiter, async (req, res) => {
      const { id, name } = deviceOf(req);
      if (!id) return void res.status(400).json({ error: "Update the app to use this." });
      const userId = res.locals.userId;
      const holder = await lockHolder(pool, userId);
      if (holder && holder !== id) return void res.status(403).json({ error: NOT_HERE });
      if (req.body?.locked === true) {
        // Or someone with a stolen sign-in could shut the owner out.
        if (!holder && !res.locals.freshSignIn && (await isNewcomer(pool, userId, id))) return void res.status(403).json({ error: "For your security, log out and sign in again, then lock your account to this phone." });
        await seeDevice(pool, userId, id, name);
        await lockTo(pool, userId, id);
        await signOutOthers(pool, userId, res.locals.sessionId);
        if (!holder) notify(userId, securityMessages.accountLocked(name));
      } else if (req.body?.locked === false) {
        await unlock(pool, userId);
        if (holder) notify(userId, securityMessages.accountUnlocked());
      } else return void res.status(400).json({ error: "Say whether to lock or unlock." });
      res.json(await view(userId, id));
    })
    .post("/devices/:ref/approve", limiter, async (req, res) => {
      const { id } = deviceOf(req);
      const userId = res.locals.userId;
      if (!id || (await lockHolder(pool, userId)) !== id) return void res.status(403).json({ error: NOT_HERE });
      const approved = await approveDevice(pool, userId, String(req.params.ref));
      if (!approved) return void res.status(404).json({ error: "Not found." });
      notify(userId, securityMessages.deviceApproved(approved));
      res.json(await view(userId, id));
    });
};
