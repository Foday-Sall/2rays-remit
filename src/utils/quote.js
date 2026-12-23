import { GMD_PER_USD } from '../theme';

// Demo prices. The backend will serve these so the client can change them without a new app.
export const PRICING = { rate: GMD_PER_USD, profitPct: 0.01, payoutPct: 0.016, stripePct: 0.029, stripeFlatUsd: 0.3, minUsd: 5, maxUsd: 1000 };

// The fee is grossed up so card and payout costs are covered and the customer sees one total.
export function makeQuote(sendUsd, pricing = PRICING) {
  const send = Math.round(Number(sendUsd) * 100) / 100;
  if (!(send >= pricing.minUsd && send <= pricing.maxUsd)) return null;
  const raw = (send * (1 + pricing.payoutPct + pricing.profitPct) + pricing.stripeFlatUsd) / (1 - pricing.stripePct);
  const totalUsd = Math.ceil(raw * 100 - 1e-6) / 100;
  return { sendUsd: send, feeUsd: +(totalUsd - send).toFixed(2), totalUsd, receiveGmd: Math.floor(send * pricing.rate), rate: pricing.rate };
}
