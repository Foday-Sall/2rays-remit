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
    if (e.httpStatus === 401 || e.httpStatus === 403) return { status: "failed", payoutId: null, error: "Waychit did not accept the key." };
    const error = e.reason.slice(0, 300);
    if (e.httpStatus !== 400 && e.httpStatus !== 409) return { status: "unknown", payoutId: null, error };
    return afterRefusal(waychit, p.id, error);
  }
}

// Waychit also refuses a payout it already made. Calling that one failed would make the admin pay twice.
async function afterRefusal(waychit: PayoutClient, id: string, error: string) {
  try {
    const made = await waychit.findByTransfer(id);
    return made ? { status: made.status, payoutId: made.id, error: null } : { status: "failed", payoutId: null, error };
  } catch (e) {
    if (!(e instanceof PayoutError)) throw e;
    return { status: "unknown", payoutId: null, error };
  }
}
