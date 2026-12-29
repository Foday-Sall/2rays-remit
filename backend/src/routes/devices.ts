import { Router } from "express";
import type { Deps } from "../deps.ts";
import { deviceOf } from "../middleware/deviceGate.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { approveDevice, listDevices, lockHolder, lockTo, seeDevice, unlock } from "../repositories/devices.ts";

const NOT_HERE = "Only the phone this account is locked to can do that.";

export const deviceRoutes = ({ pool, getUser }: Deps) => {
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
      if (id) await seeDevice(pool, res.locals.userId, id, name);
      res.json(await view(res.locals.userId, id));
    })
    .put("/devices/lock", async (req, res) => {
      const { id, name } = deviceOf(req);
      if (!id) return void res.status(400).json({ error: "Update the app to use this." });
      const userId = res.locals.userId;
      const holder = await lockHolder(pool, userId);
      if (holder && holder !== id) return void res.status(403).json({ error: NOT_HERE });
      if (req.body?.locked === true) {
        await seeDevice(pool, userId, id, name);
        await lockTo(pool, userId, id);
      } else if (req.body?.locked === false) await unlock(pool, userId);
      else return void res.status(400).json({ error: "Say whether to lock or unlock." });
      res.json(await view(userId, id));
    })
    .post("/devices/:ref/approve", async (req, res) => {
      const { id } = deviceOf(req);
      const userId = res.locals.userId;
      if (!id || (await lockHolder(pool, userId)) !== id) return void res.status(403).json({ error: NOT_HERE });
      if (!(await approveDevice(pool, userId, String(req.params.ref)))) return void res.status(404).json({ error: "Not found." });
      res.json(await view(userId, id));
    });
};
