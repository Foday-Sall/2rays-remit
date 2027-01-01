import { createAuthMiddleware, getIP, isAPIError } from "better-auth/api";
import type { BetterAuthPlugin } from "better-auth";
import type { Pool } from "pg";
import type { Background } from "../services/system/background.ts";
import { addRefusedCode, addSignIn, isBanned } from "../repositories/signIns.ts";

type Session = { userId: string; ipAddress?: string | null; userAgent?: string | null };
type Call = { path?: string; params?: { id?: string }; body?: { provider?: unknown } } | null;

const CODES = ["/sign-in/email-otp", "/phone-number/verify"];
const METHODS = ["google", "apple", "email", "phone"];

export function methodOf(call: Call) {
  const path = call?.path ?? "";
  const found = path.startsWith("/callback") ? call?.params?.id : path === "/sign-in/social" ? call?.body?.provider : path === "/sign-in/email-otp" ? "email" : path.startsWith("/phone-number") ? "phone" : "";
  return METHODS.includes(String(found)) ? String(found) : "unknown";
}

// Writes down every sign-in. It must stand before Better Auth's admin plugin, which stops a banned person there and then.
export function signInHistory(pool: Pool, background: Background) {
  const write = (session: Session, call: unknown, refused?: string) =>
    addSignIn(pool, { userId: session.userId, method: methodOf(call as Call), ip: session.ipAddress, userAgent: session.userAgent, refused });
  const session = {
    create: {
      before: async (opened: Session, call: unknown) => { if (await isBanned(pool, opened.userId)) background(write(opened, call, "banned")); },
      after: async (opened: Session, call: unknown) => background(write(opened, call)),
    },
  };
  return {
    id: "sign-in-history",
    init: () => ({ options: { databaseHooks: { session } } }),
    hooks: { after: [{ matcher: (call) => CODES.includes(call.path ?? ""), handler: wrongCode(pool, background) }] },
  } satisfies BetterAuthPlugin;
}

// A wrong code opens no session, so it is caught here.
const wrongCode = (pool: Pool, background: Background) => createAuthMiddleware(async (ctx) => {
  const answer = ctx.context.returned;
  if (!isAPIError(answer) || answer.body?.code === "BANNED_USER") return;
  const { email, phoneNumber: phone } = ctx.body ?? {}, ip = ctx.headers ? getIP(ctx.headers, ctx.context.options) : null;
  if (email || phone) background(addRefusedCode(pool, { email, phone, ip, userAgent: ctx.headers?.get("user-agent") }));
});
