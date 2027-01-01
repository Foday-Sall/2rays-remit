import express, { type RequestHandler } from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import type { Deps } from "./deps.ts";
import { checkOrigin, cors, onlyFrom } from "./middleware/checkOrigin.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { logRefusals } from "./middleware/logRefusals.ts";
import { healthRoutes } from "./routes/health.ts";
import { pricingRoutes } from "./routes/pricing.ts";
import { pinRoutes } from "./routes/pin.ts";
import { profileRoutes } from "./routes/profile.ts";
import { accountRoutes } from "./routes/account.ts";
import { transferRoutes } from "./routes/transfers.ts";
import { webhookRoutes } from "./routes/webhooks.ts";
import { deviceRoutes } from "./routes/devices.ts";
import { deviceGate } from "./middleware/deviceGate.ts";
import { kycRoutes } from "./routes/kyc.ts";
import { dashboardRoutes } from "./routes/dashboard/index.ts";
import { telegramRoutes } from "./routes/telegram.ts";

type AuthHandler = Parameters<typeof toNodeHandler>[0];

// Only the sign-in calls our apps use are open. Add one here when an app needs it.
const SIGN_IN_CALLS = /^\/api\/auth\/(?:get-session|sign-out|revoke-other-sessions|error|expo-authorization-proxy|callback\/[\w-]+|sign-in\/(?:social|email-otp)|email-otp\/send-verification-otp|phone-number\/(?:send-otp|verify))$/;
// Better Auth would read a body of any size, so it is read here first, with a limit.
const smallBody: RequestHandler[] = [express.text({ type: () => true, limit: "64kb" }), (req, _res, next) => { req.body ||= undefined; next(); }];

// No browser or proxy may keep a copy of these answers.
const neverStored: RequestHandler = (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); };

// The browser keeps the dashboard's built files, whose names change with their content, and asks again for the rest.
const keepBuilt = (res: express.Response, file: string) => void res.setHeader("Cache-Control", /[\\/]assets[\\/]/.test(file) ? "private, max-age=31536000, immutable" : "no-cache");

// Every dashboard address, such as /admin/activity, is the same page. The API and missing files are not.
const dashboardPage = (dir: string): RequestHandler => (req, res, next) => {
  if (req.method !== "GET" || /^\/(api|assets)(\/|$)|\.\w+$/.test(req.path)) return next();
  res.set("Cache-Control", "no-cache").sendFile("index.html", { root: dir }, (e) => e && next());
};

// Before express.json(): sign-in and the webhooks read the raw request.
export function createApp(deps: Deps, auth?: AuthHandler) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet(), neverStored);
  if (deps.perAddress) app.use(deps.perAddress);
  app.use(logRefusals);
  if (deps.adminOrigin) app.use("/admin/api", onlyFrom(deps.adminOrigin));
  if (deps.allowedOrigins) app.use(cors(deps.allowedOrigins));
  // On a locked account, only a trusted phone may sign the others out.
  app.post("/api/auth/revoke-other-sessions", deviceGate(deps));
  if (auth) app.route(SIGN_IN_CALLS).get(toNodeHandler(auth)).post(smallBody, toNodeHandler(auth));
  app.use(healthRoutes(), pricingRoutes(deps), webhookRoutes(deps));
  if (deps.adminDir) app.use("/admin", express.static(deps.adminDir, { setHeaders: keepBuilt }), dashboardPage(deps.adminDir));
  if (deps.allowedOrigins) app.use(checkOrigin(deps.allowedOrigins));
  app.use(["/account", "/profile", "/pin", "/transfers", "/kyc"], deviceGate(deps));
  app.use(kycRoutes(deps)); // before express.json(): ID photos are bigger than its limit
  app.use(express.json());
  if (deps.telegram) app.use(telegramRoutes(deps.pool, deps.telegram, deps.background, deps.notify));
  app.use(deviceRoutes(deps), profileRoutes(deps), accountRoutes(deps), pinRoutes(deps), transferRoutes(deps), dashboardRoutes(deps));
  app.use((_req, res) => void res.status(404).json({ error: "Not found." }));
  app.use(errorHandler);
  return app;
}
