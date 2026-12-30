import type { Transfer } from "../repositories/transfers.ts";

export type Payout = { id: string; status: string };

// One Gambian payout provider. Waychit today; Jokoor or another can be swapped in behind this.
export type PayoutClient = {
  send(t: Transfer): Promise<Payout>; // must be idempotent per transfer: sending twice pays once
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

// While Stripe is in test mode customers pay with pretend cards, so their transfers must never become real payouts.
// They wait, exactly as they do without a working key. Payouts an admin makes by hand still go out.
export const heldInTestMode = (real: PayoutClient): PayoutClient => {
  const refuse = async () => { throw new PayoutError(401, "Stripe is in test mode, so no real money is sent for this transfer."); };
  return { get: real.get, send: refuse, findByTransfer: refuse };
};

export function waychitClient(baseUrl: string, apiKey: string): PayoutClient {
  async function call(path: string, init: RequestInit = {}): Promise<Payout> {
    let res: Response, text: string;
    try {
      res = await fetch(baseUrl + path, { ...init, signal: AbortSignal.timeout(15000), headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...init.headers } });
      text = await res.text();
    } catch (e: any) {
      throw new PayoutError(null, e.message);
    }
    if (!res.ok) throw new PayoutError(res.status, text);
    try {
      return JSON.parse(text).data;
    } catch {
      throw new PayoutError(null, "Unreadable answer from Waychit");
    }
  }

  return {
    // Waychit returns the original payout for the same Idempotency-Key and body, so the body is built
    // only from stored transfer fields (no timestamps) to stay identical across retries.
    send(t) {
      const name = t.recipientName ?? undefined;
      const destination = t.channel === "bank" ? { accountNumber: t.accountNumber, name } : { phoneNumber: t.phoneNumber, name };
      const body = {
        channel: t.channel, amount: t.receiveGmd, destination, clientReference: t.id, reason: "2Rays Remit transfer",
        ...(t.bankName && { metadata: { bank: t.bankName } }),
      };
      return call("/v1/payouts", { method: "POST", headers: { "Idempotency-Key": t.id }, body: JSON.stringify(body) });
    },
    get: (payoutId) => call(`/v1/payouts/${encodeURIComponent(payoutId)}`),
    async findByTransfer(transferId) {
      try {
        // The docs don't say if this lookup answers with one payout or a list, so both are read.
        const found = [await call(`/v1/payouts?clientReference=${transferId}`)].flat()[0];
        return found?.id ? found : null;
      } catch (e) {
        if (e instanceof PayoutError && e.httpStatus === 404) return null;
        throw e;
      }
    },
  };
}
