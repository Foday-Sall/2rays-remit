import { fromNodeHeaders } from "better-auth/node";
import type { IncomingHttpHeaders } from "node:http";
import { auth } from "./auth.ts";

export type SignedInUser = { id: string; phoneVerified: boolean };
export type GetUser = (headers: IncomingHttpHeaders) => Promise<SignedInUser | null>;

// Turns the request's cookie into the signed-in user, the way Better Auth's Express guide does it.
export const getUser: GetUser = async (headers) => {
  const user = (await auth.api.getSession({ headers: fromNodeHeaders(headers) }))?.user;
  return user ? { id: user.id, phoneVerified: !!(user as { phoneNumberVerified?: boolean }).phoneNumberVerified } : null;
};
