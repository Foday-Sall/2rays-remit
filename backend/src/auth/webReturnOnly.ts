import { APIError, createAuthMiddleware } from "better-auth/api";
import type { BetterAuthPlugin } from "better-auth";

const APP_LINK = /^\s*(?!https?:)[a-z][a-z0-9+.-]*:/i;

// The way back from a browser carries the session, and any app on a phone can claim an app link.
// Phones sign in with the provider's own screen and send a token, which needs no way back.
export const webReturnOnly: BetterAuthPlugin = {
  id: "web-return-only",
  hooks: {
    before: [{
      matcher: (call) => call.path === "/sign-in/social",
      handler: createAuthMiddleware(async (ctx) => {
        const b = ctx.body ?? {};
        if (!b.idToken && [b.callbackURL, b.newUserCallbackURL, b.errorCallbackURL].some((url) => APP_LINK.test(String(url ?? "")))) {
          throw new APIError("BAD_REQUEST", { message: "This way of signing in is not available in the app." });
        }
      }),
    }],
  },
};
