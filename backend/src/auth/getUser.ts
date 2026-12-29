import { fromNodeHeaders } from "better-auth/node";
import type { IncomingHttpHeaders } from "node:http";
import type { createAuth } from "./createAuth.ts";

export type SignedInUser = { id: string; phoneVerified: boolean; freshSignIn?: boolean; email?: string; emailVerified?: boolean; signedInAt?: number };

const FRESH_MS = 10 * 60 * 1000;
export type GetUser = (headers: IncomingHttpHeaders) => Promise<SignedInUser | null>;

// Turns the request's cookie into the signed-in user, the way Better Auth's Express guide does it.
export const makeGetUser = (auth: Awaited<ReturnType<typeof createAuth>>): GetUser => async (headers) => {
  const found = await auth.api.getSession({ headers: fromNodeHeaders(headers) });
  if (!found) return null;
  const { user, session } = found;
  return {
    id: user.id,
    phoneVerified: !!(user as { phoneNumberVerified?: boolean }).phoneNumberVerified,
    freshSignIn: Date.now() - new Date(session.createdAt).getTime() < FRESH_MS,
    email: user.email,
    emailVerified: user.emailVerified,
    signedInAt: new Date(session.createdAt).getTime(),
  };
};
