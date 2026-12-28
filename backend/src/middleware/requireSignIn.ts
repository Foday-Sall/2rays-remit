import type { RequestHandler } from "express";
import type { Deps } from "../deps.ts";

// Puts the signed-in user's id on res.locals.userId, or stops the request.
export const requireSignIn = ({ getUser, requirePhoneVerified }: Pick<Deps, "getUser" | "requirePhoneVerified">): RequestHandler =>
  async (req, res, next) => {
    const user = await getUser(req.headers);
    if (!user) return void res.status(401).json({ error: "Please sign in." });
    if (requirePhoneVerified && !user.phoneVerified) return void res.status(403).json({ error: "Verify your phone number first." });
    res.locals.userId = user.id;
    res.locals.freshSignIn = !!user.freshSignIn;
    next();
  };
