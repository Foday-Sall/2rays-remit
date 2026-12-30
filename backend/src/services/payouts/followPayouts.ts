import type { Pool } from "pg";
import type { PayoutClient } from "../../clients/waychit.ts";
import { changePayout, claimOpenPayouts, findIdByPayoutId } from "../../repositories/adminPayouts.ts";
import type { logger } from "../system/logger.ts";

const OVER: Record<string, string> = { succeeded: "arrived", failed: "did not go through, the money stays in your Waychit balance", reversed: "was sent back to your Waychit balance" };

// Follows the payouts an admin made by hand until they are over.
export function followPayouts(pool: Pool, payouts: PayoutClient, log: Pick<typeof logger, "warn">, tell: (text: string) => void) {
  async function save(...change: Parameters<typeof changePayout> extends [Pool, ...infer Rest] ? Rest : never) {
    const p = await changePayout(pool, ...change);
    if (p && OVER[p.status]) tell(`A payout made by hand ${OVER[p.status]}\nD ${p.amount_gmd} to ${p.channel} ...${(p.phone_number ?? "").slice(-3)}`);
  }

  return {
    async check(payoutId: string) {
      const id = await findIdByPayoutId(pool, payoutId);
      if (id) await save(id, await payouts.get(payoutId), null);
    },
    // A payout can time out, and only Waychit knows how it ended, so it is asked until the payout is over.
    // It is never sent again from here: that is the admin's choice.
    async follow() {
      for (const p of await claimOpenPayouts(pool)) {
        try {
          const made = p.payout_id ? await payouts.get(p.payout_id) : await payouts.findByTransfer(p.id);
          if (made) await save(p.id, made, null, p.claimed);
          else if (p.old) await save(p.id, { status: "failed", id: null }, "Waychit never received it, so nothing was sent.", p.claimed);
        } catch (e) {
          log.warn({ err: e }, `Hand-made payout ${p.id} could not be looked up, waiting`);
        }
      }
    },
  };
}
