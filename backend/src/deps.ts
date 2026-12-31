import type { AccessCheck } from "./clients/cloudflareAccess.ts";
import type { RequestHandler } from "express";
import type { Pool } from "pg";
import type { Background } from "./services/system/background.ts";
import type { Notify, SendEmail } from "./services/messages/notify.ts";
import type { GetUser } from "./auth/getUser.ts";
import type { Payments } from "./clients/stripe.ts";
import type { DisputeService } from "./services/payments/disputes.ts";
import type { PayoutService } from "./services/payouts/payout.ts";
import type { TelegramConfig } from "./routes/telegram.ts";
import type { PayoutClient } from "./clients/waychit.ts";
import type { Vault } from "./services/security/vault.ts";

// What the routes need from outside. Tests pass their own.
export type Deps = {
  pool: Pool;
  payments: Payments;
  payouts: PayoutService;
  disputes?: DisputeService;
  getUser: GetUser;
  requirePhoneVerified?: boolean;
  adminEmails?: string[];
  access?: AccessCheck; // Cloudflare Access, when the dashboard is behind it
  adminDir?: string; // only on the Node server
  waychit?: PayoutClient;
  vault?: Vault; // without it the ID check is off
  tell?: (text: string) => void; // a Telegram message to the admins
  telegram?: TelegramConfig;
  allowedOrigins?: string[];
  adminOrigin?: string; // the only address whose pages may use /admin/api
  background?: Background;
  notify?: Notify; // emails the account owner
  mail?: SendEmail; // emails an address, for when the account is gone
  limiter?: () => RequestHandler;
  perAddress?: RequestHandler; // only on the Node server; Cloudflare has its own
};
