import express from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import type { Deps } from "./deps.ts";
import { checkOrigin, cors } from "./middleware/checkOrigin.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { adminRoutes } from "./routes/admin.ts";
import { healthRoutes } from "./routes/health.ts";
import { pricingRoutes } from "./routes/pricing.ts";
import { pinRoutes } from "./routes/pin.ts";
import { profileRoutes } from "./routes/profile.ts";
import { transferRoutes } from "./routes/transfers.ts";
import { webhookRoutes } from "./routes/webhooks.ts";
import { deviceRoutes } from "./routes/devices.ts";
import { deviceGate } from "./middleware/deviceGate.ts";
import { kycRoutes } from "./routes/kyc.ts";
import { dashboardRoutes } from "./routes/dashboard.ts";
import { telegramRoutes } from "./routes/telegram.ts";

type AuthHandler = Parameters<typeof toNodeHandler>[0];

// Order matters: Better Auth and the webhooks read the raw request, so they come before express.json().
export function createApp(deps: Deps, auth?: AuthHandler) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  if (deps.allowedOrigins) app.use(cors(deps.allowedOrigins));
  if (auth) app.all("/api/auth/*splat", toNodeHandler(auth));
  app.use(healthRoutes(), pricingRoutes(deps), webhookRoutes(deps));
  if (deps.adminDir) app.use("/admin", express.static(deps.adminDir));
  if (deps.allowedOrigins) app.use(checkOrigin(deps.allowedOrigins));
  app.use(["/profile", "/pin", "/transfers", "/kyc"], deviceGate(deps));
  app.use(kycRoutes(deps)); // before express.json: ID photos are bigger than its limit
  app.use(express.json());
  if (deps.telegram) app.use(telegramRoutes(deps.pool, deps.telegram, deps.background, deps.notify));
  app.use(deviceRoutes(deps), profileRoutes(deps), pinRoutes(deps), transferRoutes(deps), adminRoutes(deps), dashboardRoutes(deps));
  app.use((_req, res) => void res.status(404).json({ error: "Not found." }));
  app.use(errorHandler);
  return app;
}
