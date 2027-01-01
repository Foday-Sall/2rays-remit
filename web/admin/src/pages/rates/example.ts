import type { Values } from './fields';

// The same sum the server does in quote.ts, to show what a change will do. Null while a box is empty or wrong.
export function example(sendUsd: number, v: Values) {
  const [rate, fee, stripe, flat, payout] = ['rate', 'feePercent', 'stripePercent', 'stripeFlat', 'payoutPercent'].map((k) => (v[k].trim() === '' ? NaN : Number(v[k])));
  const send = sendUsd * 100;
  const pays = Math.ceil(+((send * (1 + (payout + fee) / 100) + flat * 100) / (1 - stripe / 100)).toFixed(6));
  if (!Number.isFinite(pays) || !Number.isFinite(rate) || pays < send) return null;
  const toStripe = Math.round((pays * stripe) / 100 + flat * 100), toWaychit = Math.round((send * payout) / 100);
  return { pays, gets: Math.floor(+(sendUsd * rate).toFixed(4)), toStripe, toWaychit, keep: pays - send - toStripe - toWaychit };
}
