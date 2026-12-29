import { betterAuth } from "better-auth";
import { captcha, emailOTP, phoneNumber } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import type { Pool } from "pg";
import { env, requireEnv } from "../config/env.ts";
import { appleProvider } from "./apple.ts";
import { checkCode, sendCode } from "../clients/twilio.ts";
import type { Background } from "../services/background.ts";

export type AuthDeps = {
  pool: Pool;
  background: Background;
  // Email sign-in is on only when there is a way to send the code. Must never throw.
  sendMail?: (to: string, subject: string, text: string) => Promise<void>;
  // Says hello once, when an account is first made. Must never throw.
  welcome?: (to: string, name: string) => Promise<void>;
};

// Providers turn on only when their keys are in the environment, so nothing half-configured is reachable.
export async function createAuth({ pool, background, sendMail, welcome }: AuthDeps) {
  const hasGoogle = !!env("GOOGLE_WEB_CLIENT_ID");
  const hasApple = !!env("APPLE_PRIVATE_KEY");
  const hasPhone = !!env("TWILIO_VERIFY_SERVICE_SID");
  const turnstile = env("TURNSTILE_SECRET_KEY");

  return betterAuth({
    baseURL: env("BETTER_AUTH_URL", "http://localhost:3000"),
    secret: requireEnv("BETTER_AUTH_SECRET"),
    database: pool,
    // Only a proven address (Google, Apple) gets mail, so nobody can have us write to a stranger.
    ...(welcome && {
      databaseHooks: { user: { create: { after: async (user) => { if (user.emailVerified) background(welcome(user.email, user.name)); } } } },
    }),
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
      // Bots abuse the routes that send a code, so those ask for a Turnstile token when a key is set.
      ...(turnstile
        ? [captcha({ provider: "cloudflare-turnstile", secretKey: turnstile, endpoints: ["/email-otp/send-verification-otp", "/phone-number/send-otp"] })]
        : []),
      ...(sendMail
        ? [emailOTP({
            // Not awaited: the time it takes would show whether the address has an account.
            sendVerificationOTP: async ({ email, otp }) => {
              background(sendMail(email, "Your 2Rays code", `Your 2Rays code is ${otp}. It expires in 5 minutes. If you did not ask for it, ignore this email.`));
            },
          })]
        : []),
      ...(hasPhone
        ? [phoneNumber({
            // Not awaited on purpose: waiting on the SMS would show whether the number exists.
            sendOTP: ({ phoneNumber }) => { background(sendCode(phoneNumber)); },
            verifyOTP: ({ phoneNumber, code }) => checkCode(phoneNumber, code),
          })]
        : []),
    ],
    // The header holding the caller's real address. Caddy sets x-forwarded-for; Cloudflare sets cf-connecting-ip.
    advanced: {
      ipAddress: { ipAddressHeaders: [env("CLIENT_IP_HEADER", "x-forwarded-for")] },
      backgroundTasks: { handler: background },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/email-otp/send-verification-otp": { window: 60, max: 3 }, "/sign-in/email-otp": { window: 60, max: 10 },
        "/phone-number/send-otp": { window: 60, max: 3 }, "/phone-number/verify": { window: 60, max: 10 } },
    },
  });
}
