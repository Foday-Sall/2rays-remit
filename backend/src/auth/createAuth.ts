import { betterAuth } from "better-auth";
import { admin, captcha, emailOTP, phoneNumber } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import type { Pool } from "pg";
import { env, requireEnv } from "../config/env.ts";
import { appleProvider } from "./apple.ts";
import { signInHistory } from "./signInHistory.ts";
import { webReturnOnly } from "./webReturnOnly.ts";
import { checkCode, sendCode } from "../clients/twilio.ts";
import type { Background } from "../services/system/background.ts";
import { allowAlert, allowCode } from "../services/security/codeLimit.ts";
import { adminAlert } from "../services/telegram/send.ts";
import { signInCodeMessage, welcomeMessage } from "../services/messages/emails.ts";
import { HELP } from "../services/messages/layout.ts";
import type { SendEmail } from "../services/messages/notify.ts";

export type AuthDeps = {
  pool: Pool;
  background: Background;
  mail?: SendEmail; // must never throw
};

export async function createAuth({ pool, background, mail }: AuthDeps) {
  const hasGoogle = !!env("GOOGLE_WEB_CLIENT_ID");
  const hasApple = !!env("APPLE_PRIVATE_KEY");
  const hasPhone = !!env("TWILIO_VERIFY_SERVICE_SID");
  const turnstile = env("TURNSTILE_SECRET_KEY");
  const limited = async (address: string, send: () => Promise<unknown>) => {
    if (await allowCode(pool, address, adminAlert(pool, background))) await send();
  };

  return betterAuth({
    baseURL: env("BETTER_AUTH_URL", "http://localhost:3000"),
    secret: requireEnv("BETTER_AUTH_SECRET"),
    database: pool,
    // Only a verified address gets mail, so nobody can make us write to a stranger.
    ...(mail && {
      databaseHooks: { user: { create: { after: async (user) => {
        const welcome = welcomeMessage(user.name);
        if (user.emailVerified) background(allowAlert(pool, user.email, "welcome").then((ok) => (ok ? mail(user.email, welcome) : undefined)));
      } } } },
    }),
    account: { encryptOAuthTokens: true },
    trustedOrigins: ["com.tworays.remit://", "https://appleid.apple.com", env("WEB_ORIGIN")].filter(Boolean),
    socialProviders: {
      ...(hasGoogle && {
        google: {
          clientId: [env("GOOGLE_WEB_CLIENT_ID"), env("GOOGLE_IOS_CLIENT_ID"), env("GOOGLE_ANDROID_CLIENT_ID")].filter(Boolean),
          clientSecret: env("GOOGLE_CLIENT_SECRET"),
        },
      }),
      ...(hasApple && { apple: await appleProvider() }),
    },
    plugins: [
      expo(),
      webReturnOnly,
      signInHistory(pool, background),
      // Refuses banned people. Its own addresses stay closed: the dashboard has its own.
      admin({ bannedUserMessage: `This account cannot sign in. Write to ${HELP}.` }),
      ...(turnstile
        ? [captcha({ provider: "cloudflare-turnstile", secretKey: turnstile, endpoints: ["/email-otp/send-verification-otp", "/phone-number/send-otp"] })]
        : []),
      // Off without Turnstile, or bots could send mail from our domain.
      ...(mail && turnstile
        ? [emailOTP({
            // Not awaited: the time it takes would show whether the address has an account.
            sendVerificationOTP: async ({ email, otp }) => { background(limited(email, () => mail(email, signInCodeMessage(otp)))); },
          })]
        : []),
      ...(hasPhone
        ? [phoneNumber({
            // Not awaited, for the same reason.
            sendOTP: ({ phoneNumber }) => { background(limited(phoneNumber, () => sendCode(phoneNumber))); },
            verifyOTP: ({ phoneNumber, code }) => checkCode(phoneNumber, code),
          })]
        : []),
    ],
    // Caddy sends the caller's address in x-forwarded-for, Cloudflare in cf-connecting-ip.
    advanced: {
      ipAddress: { ipAddressHeaders: [env("CLIENT_IP_HEADER", "x-forwarded-for")] },
      backgroundTasks: { handler: background },
      database: { joins: true }, // reads the session and its user in one query
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        // By the hour, or one address could use up the codes of everyone.
        "/email-otp/send-verification-otp": { window: 3600, max: 30 }, "/sign-in/email-otp": { window: 60, max: 10 },
        "/phone-number/send-otp": { window: 3600, max: 30 }, "/phone-number/verify": { window: 60, max: 10 } },
    },
  });
}
