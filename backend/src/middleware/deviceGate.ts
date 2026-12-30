import type { Request, RequestHandler } from "express";
import type { Deps } from "../deps.ts";
import { lockHolder, seeDevice } from "../repositories/devices.ts";
import { securityMessages } from "../services/messages/emails.ts";

export const deviceOf = (req: Request) => {
  const id = req.header("x-device-id") ?? "";
  const name = (req.header("x-device-name") ?? "").replace(/[^\x20-\x7e]/g, "").trim().slice(0, 60);
  return { id: /^[A-Za-z0-9-]{16,64}$/.test(id) ? id : "", name: name || "Unknown device" };
};

export const LOCKED = "This account is locked to another phone. On that phone open 2Rays, go to Settings, then Your connected devices, and approve this one. Then sign in again.";

// A locked account answers only to devices its owner trusts.
export const deviceGate = ({ pool, getUser, notify = () => {} }: Pick<Deps, "pool" | "getUser" | "notify">): RequestHandler => async (req, res, next) => {
  const user = await getUser(req.headers);
  if (!user) return next();
  res.locals.userId = user.id; // for the log
  const { id, name } = deviceOf(req);
  // Our apps always send a device id. A copied session without one counts as its own device, so the owner still
  // gets the "new device" email. On a locked account it is refused.
  const device = id || (user.sessionId && !(await lockHolder(pool, user.id)) ? `session-${user.sessionId}` : "");
  const { trusted, added } = device ? await seeDevice(pool, user.id, device, name) : { trusted: false, added: false };
  if (added) notify(user.id, trusted ? securityMessages.newDevice(name) : securityMessages.deviceWaiting(name));
  if (trusted || !(await lockHolder(pool, user.id))) return next();
  res.status(403).json({ error: LOCKED, code: "DEVICE_LOCKED" });
};
