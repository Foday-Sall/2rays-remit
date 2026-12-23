import { BadRequest } from "../errors.ts";

// Same math as the app. All in whole numbers (BigInt) so rounding never drifts by a cent.
export type Pricing = {
  rate: number; profitPct: number; payoutPct: number; stripePct: number;
  stripeFlatUsd: number; minUsd: number; maxUsd: number;
};
export type Quote = { sendCents: number; feeCents: number; totalCents: number; receiveGmd: number; rate: number };

const scaled = (value: number, decimals: number) => BigInt(Math.round(value * 10 ** decimals));

// The fee is grossed up so Stripe's cut, the payout fee and the profit are all covered, and the
// customer sees one total. Rounded up to the cent, never down.
export function makeQuote(sendUsd: number, p: Pricing): Quote {
  const sendCents = Math.round(sendUsd * 100);
  if (!Number.isFinite(sendCents) || sendCents < p.minUsd * 100 || sendCents > p.maxUsd * 100) {
    throw new BadRequest(`Amount must be between $${p.minUsd} and $${p.maxUsd}`);
  }
  const one = 100000n;
  const grossScaled = BigInt(sendCents) * (one + scaled(p.payoutPct, 5) + scaled(p.profitPct, 5)) + scaled(p.stripeFlatUsd, 2) * one;
  const divisor = one - scaled(p.stripePct, 5);
  const totalCents = Number((grossScaled + divisor - 1n) / divisor);
  const receiveGmd = Number((BigInt(sendCents) * scaled(p.rate, 4)) / 1000000n);
  return { sendCents, feeCents: totalCents - sendCents, totalCents, receiveGmd, rate: p.rate };
}
