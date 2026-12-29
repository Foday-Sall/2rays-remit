import type { Request, RequestHandler } from "express";
import type { Deps } from "../deps.ts";
import { lockHolder, seeDevice } from "../repositories/devices.ts";
import { securityMessages } from "../services/emails.ts";

export const deviceOf = (req: Request) => {
  const id = req.header("x-device-id") ?? "";
  const name = (req.header("x-device-name") ?? "").replace(/[^\x20-\x7e]/g, "").trim().slice(0, 60);
  return { id: /^[A-Za-z0-9-]{16,64}$/.test(id) ? id : "", name: name || "Unknown device" };
};

export const LOCKED = "This account is locked to another phone. On that phone open 2Rays, go to Settings, then Your connected devices, and approve this one. Then sign in again.";

// A locked account answers only to devices its owner trusts. Requests that are not signed in are left to requireSignIn.
export const deviceGate = ({ pool, getUser, notify = () => {} }: Pick<Deps, "pool" | "getUser" | "notify">): RequestHandler => async (req, res, next) => {
  const user = await getUser(req.headers);
  if (!user) return next();
  const { id, name } = deviceOf(req);
  const { trusted, added } = id ? await seeDevice(pool, user.id, id, name) : { trusted: false, added: false };
  if (added) notify(user.id, trusted ? securityMessages.newDevice(name) : securityMessages.deviceWaiting(name));
  if (trusted || !(await lockHolder(pool, user.id))) return next();
  res.status(403).json({ error: LOCKED, code: "DEVICE_LOCKED" });
};
