import type { Pool } from "pg";
import type { Background } from "../services/system/background.ts";
import { addSignIn } from "../repositories/signIns.ts";

type Session = { userId: string; ipAddress?: string | null; userAgent?: string | null };
type Call = { path?: string; params?: { id?: string }; body?: { provider?: unknown } } | null;

const METHODS = ["google", "apple", "email", "phone"];

export function methodOf(call: Call) {
  const path = call?.path ?? "";
  const found = path.startsWith("/callback") ? call?.params?.id : path === "/sign-in/social" ? call?.body?.provider : path === "/sign-in/email-otp" ? "email" : path.startsWith("/phone-number") ? "phone" : "";
  return METHODS.includes(String(found)) ? String(found) : "unknown";
}

// Runs each time Better Auth opens a session.
export const signInHistory = (pool: Pool, background: Background) => ({
  create: {
    after: async (session: Session, call: unknown) => background(addSignIn(pool, { userId: session.userId, method: methodOf(call as Call), ip: session.ipAddress, userAgent: session.userAgent })),
  },
});
