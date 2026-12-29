import type { RequestHandler } from "express";
import type { Pool } from "pg";
import type { Background } from "./services/background.ts";
import type { Notify } from "./services/notify.ts";
import type { GetUser } from "./auth/getUser.ts";
import type { Payments } from "./clients/stripe.ts";
import type { PayoutService } from "./services/payout.ts";
import type { TelegramConfig } from "./routes/telegram.ts";

// Everything the routes need from outside, passed in once so tests can swap each piece.
export type Deps = {
  pool: Pool;
  payments: Payments;
  payouts: PayoutService;
  getUser: GetUser;
  requirePhoneVerified?: boolean;
  adminKey?: string;
  telegram?: TelegramConfig;
  allowedOrigins?: string[];
  background?: Background; // defaults to simply carrying on
  notify?: Notify; // email to the account owner; off without a mail key
  limiter?: () => RequestHandler; // defaults to counting in this server's memory
};
