// The server does the same sum, in backend/src/services/payments/quote.ts.
export function makeQuote(sendUsd, pricing) {
  if (!pricing) return null;
  const send = Math.round(Number(sendUsd) * 100) / 100;
  if (!(send >= pricing.minUsd && send <= pricing.maxUsd)) return null;
  const raw = send * (1 + pricing.feePct) + pricing.feeFlatUsd;
  const totalUsd = Math.ceil(raw * 100 - 1e-6) / 100;
  return { sendUsd: send, feeUsd: +(totalUsd - send).toFixed(2), totalUsd, receiveGmd: Math.floor(send * pricing.rate), rate: pricing.rate };
}
