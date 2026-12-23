import { betterAuth } from "better-auth";
import { emailOTP, phoneNumber } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import { env, requireEnv } from "../config/env.ts";
import { pool } from "../db/pool.ts";
import { appleProvider } from "./apple.ts";
import { sendMail } from "../clients/resend.ts";
import { checkCode, sendCode } from "../clients/twilio.ts";

const hasGoogle = !!env("GOOGLE_WEB_CLIENT_ID");
const hasApple = !!env("APPLE_PRIVATE_KEY");
const hasEmail = !!env("RESEND_API_KEY");
const hasPhone = !!env("TWILIO_VERIFY_SERVICE_SID");

// Providers turn on only when their keys are in the environment, so nothing half-configured is reachable.
export const auth = betterAuth({
  baseURL: env("BETTER_AUTH_URL", "http://localhost:3000"),
  secret: requireEnv("BETTER_AUTH_SECRET"),
  database: pool,
  trustedOrigins: ["com.tworays.remit://", "https://appleid.apple.com"],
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
    ...(hasEmail
      ? [emailOTP({
          sendVerificationOTP: async ({ email, otp }) => {
            void sendMail(email, "Your 2Rays code", `Your 2Rays code is ${otp}. It expires in 5 minutes. If you did not ask for it, ignore this email.`);
          },
        })]
      : []),
    ...(hasPhone
      ? [phoneNumber({
          // Not awaited on purpose: waiting on the SMS would show whether the number exists.
          sendOTP: ({ phoneNumber }) => { void sendCode(phoneNumber); },
          verifyOTP: ({ phoneNumber, code }) => checkCode(phoneNumber, code),
        })]
      : []),
  ],
  // The server sits behind Caddy, which sets this header; the port is never open to the internet directly.
  advanced: { ipAddress: { ipAddressHeaders: [env("CLIENT_IP_HEADER", "x-forwarded-for")] } },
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
