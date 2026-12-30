import type { RequestHandler } from "express";
import type { Pool } from "pg";
import type { Background } from "./services/background.ts";
import type { Notify } from "./services/notify.ts";
import type { GetUser } from "./auth/getUser.ts";
import type { Payments } from "./clients/stripe.ts";
import type { DisputeService } from "./services/disputes.ts";
import type { PayoutService } from "./services/payout.ts";
import type { TelegramConfig } from "./routes/telegram.ts";
import type { PayoutClient } from "./clients/waychit.ts";
import type { Vault } from "./services/vault.ts";

// Everything the routes need from outside, passed in once so tests can swap each piece.
export type Deps = {
  pool: Pool;
  payments: Payments;
  payouts: PayoutService;
  disputes?: DisputeService;
  getUser: GetUser;
  requirePhoneVerified?: boolean;
  adminKey?: string;
  adminEmails?: string[]; // Google accounts that may open the dashboard
  adminDir?: string; // the dashboard's files; the Node server only
  waychit?: PayoutClient; // for hand-made payouts
  vault?: Vault; // protects ID photos; without it the ID check is off
  tell?: (text: string) => void; // a Telegram note to the admins
  telegram?: TelegramConfig;
  allowedOrigins?: string[];
  background?: Background; // defaults to simply carrying on
  notify?: Notify; // email to the account owner; off without a mail key
  limiter?: () => RequestHandler; // defaults to counting in this server's memory
};
