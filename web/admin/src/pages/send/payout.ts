import { api } from '@/lib/api';
import type { Payout, Pricing } from '@/lib/types';

// Kept outside the page: leaving and coming back must not make a new id for the same payout.
let payoutId = crypto.randomUUID();

export type Form = { paidBy: string; dollars: string; sender: string; proof: string; channel: string; phone: string; account: string; amount: string; name: string; note: string; fromDollars: boolean };

export const phoneOf = (typed: string) => `+220${typed.replace(/\D/g, '').replace(/^220/, '')}`;

export const accountOf = (typed: string) => typed.replace(/\D/g, '');

export async function sendPayout(f: Form) {
  const result = await api<Payout>('/admin/api/payouts', 'POST', {
    id: payoutId, channel: f.channel, ...(f.channel === 'bank' ? { accountNumber: accountOf(f.account) } : { phoneNumber: phoneOf(f.phone) }), amountGmd: f.amount, recipientName: f.name, note: f.note,
    ...(f.paidBy && { paidBy: f.paidBy, receivedUsd: f.dollars, senderName: f.sender, paymentRef: f.proof }),
  });
  // "Not confirmed" keeps the same id, so trying again cannot pay twice.
  if (result.status !== 'unknown') payoutId = crypto.randomUUID();
  return result;
}

// The live rate, less our fee and Waychit's cost. No card was used, so no Stripe cost.
export function dalasiFor(dollars: string, price: Pricing) {
  const cents = Math.round(Number(dollars) * 100);
  return cents > 0 ? String(Math.floor((cents / 100 / (1 + price.profitPct + price.payoutPct)) * price.rate)) : null;
}
