import { Router } from "express";
import type { Deps } from "../../deps.ts";
import { requireAdmin } from "../../middleware/requireAdmin.ts";
import { activityRoutes } from "./activity.ts";
import { customerRoutes } from "./customer.ts";
import { customersRoutes } from "./customers.ts";
import { kycRoutes } from "./kyc.ts";
import { overviewRoutes } from "./overview.ts";
import { paymentRoutes } from "./payments.ts";
import { payoutRoutes } from "./payouts.ts";
import { pricingRoutes } from "./pricing.ts";
import { signInRoutes } from "./signIns.ts";
import { signoutRoutes } from "./signout.ts";
import { summaryRoutes } from "./summary.ts";
import { transferRoutes } from "./transfers.ts";

// The one door to the dashboard: every page below sits behind requireAdmin.
// Changes that can move money are also sent to Telegram, so a stolen login is noticed.
export const dashboardRoutes = (deps: Deps) =>
  Router().use("/admin/api", requireAdmin(deps),
    summaryRoutes(deps), overviewRoutes(deps), transferRoutes(deps), kycRoutes(deps), customersRoutes(deps), customerRoutes(deps),
    paymentRoutes(deps), payoutRoutes(deps), pricingRoutes(deps), activityRoutes(deps), signoutRoutes(deps), signInRoutes(deps));
