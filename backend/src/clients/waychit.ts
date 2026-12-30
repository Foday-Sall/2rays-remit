import type { Transfer } from "../repositories/transfers.ts";

export type Payout = { id: string; status: string };

export type PayoutClient = {
  send(t: Transfer): Promise<Payout>; // sending twice must pay once
  get(payoutId: string): Promise<Payout>;
  findByTransfer(transferId: string): Promise<Payout | null>; // null means it never made a payout
};

export class PayoutError extends Error {
  httpStatus: number | null;
  reason: string;
  constructor(httpStatus: number | null, reason: string) {
    super(reason);
    this.httpStatus = httpStatus;
    this.reason = reason;
  }
}

// With Stripe in test mode the cards are pretend, so customers' transfers wait and never become real payouts.
// Payouts an admin makes by hand still go out.
export const heldInTestMode = (real: PayoutClient): PayoutClient => {
  const refuse = async () => { throw new PayoutError(401, "Stripe is in test mode, so no real money is sent for this transfer."); };
  return { get: real.get, send: refuse, findByTransfer: refuse };
};

// Without an id and a status the answer says nothing about the money.
function readable(p: any): Payout {
  if (typeof p?.id !== "string" || typeof p.status !== "string") throw new PayoutError(null, "Unreadable answer from Waychit");
  return p;
}

export function waychitClient(baseUrl: string, apiKey: string): PayoutClient {
  async function call(path: string, init: RequestInit = {}): Promise<unknown> {
    let res: Response, text: string;
    try {
      res = await fetch(baseUrl + path, { ...init, signal: AbortSignal.timeout(15000), headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...init.headers } });
      text = await res.text();
    } catch (e: any) {
      throw new PayoutError(null, e.message);
    }
    if (!res.ok) throw new PayoutError(res.status, text.slice(0, 500));
    try {
      return JSON.parse(text).data;
    } catch {
      throw new PayoutError(null, "Unreadable answer from Waychit");
    }
  }

  return {
    // The body must be the same on every retry, or Waychit refuses it. So only stored fields, no timestamps.
    async send(t) {
      const name = t.recipientName ?? undefined;
      const destination = t.channel === "bank" ? { accountNumber: t.accountNumber, name } : { phoneNumber: t.phoneNumber, name };
      const body = {
        channel: t.channel, amount: t.receiveGmd, destination, clientReference: t.id, reason: "2Rays Remit transfer",
        ...(t.bankName && { metadata: { bank: t.bankName } }),
      };
      return readable(await call("/v1/payouts", { method: "POST", headers: { "Idempotency-Key": t.id }, body: JSON.stringify(body) }));
    },
    get: async (payoutId) => readable(await call(`/v1/payouts/${encodeURIComponent(payoutId)}`)),
    async findByTransfer(transferId) {
      try {
        // The docs don't say if this lookup answers with one payout or a list, so both are read.
        const found = await call(`/v1/payouts?clientReference=${transferId}`);
        if (found === null || (Array.isArray(found) && !found.length)) return null;
        // "Never made" leads to a refund, so anything unclear is an error and the money waits.
        const payout = readable(Array.isArray(found) ? found[0] : found) as Payout & { clientReference?: string | null };
        if (payout.clientReference && payout.clientReference !== transferId) throw new PayoutError(null, "Waychit answered with another payout");
        return payout;
      } catch (e) {
        if (e instanceof PayoutError && e.httpStatus === 404) return null;
        throw e;
      }
    },
  };
}
