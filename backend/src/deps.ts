import type { Pool } from "pg";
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
};
