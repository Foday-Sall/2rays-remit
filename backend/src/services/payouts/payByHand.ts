import { PayoutError, type PayoutClient } from "../../clients/waychit.ts";
import type { AdminPayout } from "../../repositories/adminPayouts.ts";
import type { Transfer } from "../../repositories/transfers.ts";

// Sends one payout an admin made by hand, and says how it ended.
export async function payByHand(waychit: PayoutClient, p: AdminPayout) {
  try {
    const made = await waychit.send({ id: p.id, channel: p.channel, phoneNumber: p.phone_number, recipientName: p.recipient_name, receiveGmd: Number(p.amount_gmd), accountNumber: p.account_number, bankName: null } as Transfer);
    return { status: made.status, payoutId: made.id, error: null };
  } catch (e) {
    if (!(e instanceof PayoutError)) throw e;
    // A refusal is final. Anything else may or may not have gone through, and only Waychit knows.
    const status = e.httpStatus && [400, 401, 403, 409].includes(e.httpStatus) ? "failed" : "unknown";
    return { status, payoutId: null, error: e.httpStatus === 401 || e.httpStatus === 403 ? "Waychit did not accept the key." : e.reason.slice(0, 300) };
  }
}
