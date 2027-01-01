import { fromNodeHeaders } from "better-auth/node";
import type { IncomingHttpHeaders } from "node:http";
import type { createAuth } from "./createAuth.ts";

export type SignedInUser = { id: string; phoneVerified: boolean; freshSignIn?: boolean; email?: string; emailVerified?: boolean; signedInAt?: number; sessionId?: string };

const FRESH_MS = 10 * 60 * 1000;
export type GetUser = (headers: IncomingHttpHeaders) => Promise<SignedInUser | null>;

export const makeGetUser = (auth: Awaited<ReturnType<typeof createAuth>>): GetUser => {
  const ask = async (headers: IncomingHttpHeaders): Promise<SignedInUser | null> => {
    const found = await auth.api.getSession({ headers: fromNodeHeaders(headers) });
    if (!found || (found.user as { banned?: boolean | null }).banned) return null;
    const { user, session } = found;
    return {
      id: user.id,
      phoneVerified: !!(user as { phoneNumberVerified?: boolean }).phoneNumberVerified,
      freshSignIn: Date.now() - new Date(session.createdAt).getTime() < FRESH_MS,
      email: user.email,
      emailVerified: user.emailVerified,
      signedInAt: new Date(session.createdAt).getTime(),
      sessionId: session.id,
    };
  };
  // Asked once per request, however many checks need it.
  const asked = new WeakMap<IncomingHttpHeaders, Promise<SignedInUser | null>>();
  return (headers) => {
    let answer = asked.get(headers);
    if (!answer) asked.set(headers, (answer = ask(headers)));
    return answer;
  };
};
