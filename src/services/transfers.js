// The calls to our server around a payment. The phone and web payment screens both use these.
import * as Crypto from 'expo-crypto';
import { api } from './api';
import { API_URL } from './config';
import { WALLETS } from '../utils/providers';
import { displayPhone } from '../utils/phone';

// The server prices the transfer and owns the amount; the app only says who gets it.
function startTransfer({ sendUsd, channel, phone, accountNumber, bankName, recipientName }, clientKey) {
  const bank = channel === 'bank';
  return api('/transfers', {
    method: 'POST',
    headers: { 'Idempotency-Key': clientKey },
    body: {
      sendUsd, channel, recipientName,
      ...(bank ? { accountNumber, bankName } : { phoneNumber: `+220${String(phone).replace(/\D/g, '').replace(/^220/, '')}` }),
    },
  });
}

export async function createIntent(transferId, paymentMethodId, done) {
  const res = await api(`/transfers/${transferId}/payment-intent`, { method: 'POST', body: { paymentMethodId } });
  if (res.ok) return done({ clientSecret: res.body.clientSecret });
  done({ error: { code: 'Failed', message: res.body.error || 'Could not reach the payment server.' } });
}

// What a transfer's server status means to the person who sent it.
const STATUS_LABELS = { DELIVERED: 'Completed', PAYOUT_FAILED: 'Refund on the way', REFUNDED: 'Refunded' };

const labelOf = (status) => STATUS_LABELS[status] || 'On its way';

// One transfer from the server, in the shape the history screens show.
function toTx(t) {
  const contactPhone = t.accountNumber || t.phoneNumber || '';
  const contactName = t.recipientName || (t.accountNumber ? `Account ${t.accountNumber}` : displayPhone(contactPhone));
  return {
    id: `tx-${t.id}`, transferId: t.id, reference: `2R-${t.id.slice(0, 8).toUpperCase()}`,
    type: t.channel === 'bank' ? 'bank' : 'wallet', title: `Sent to ${contactName}`, contactName, contactPhone,
    ...(t.accountNumber && { accountNumber: t.accountNumber }),
    provider: t.bankName || WALLETS.find((w) => w.id === t.channel)?.name || 'Bank deposit',
    amount: -t.receiveGmd, amountGmd: t.receiveGmd, amountUsd: t.sendCents / 100, exchangeRate: t.rate,
    feeUsd: t.feeCents / 100, feeGmd: +((t.feeCents / 100) * t.rate).toFixed(2), paidUsd: t.totalCents / 100,
    status: labelOf(t.status), date: t.createdAt,
  };
}

// The real history, so it is the same on every phone and browser. Null when the server cannot be reached.
export async function fetchHistory() {
  if (!API_URL) return null;
  const res = await api('/transfers');
  return res.ok && Array.isArray(res.body) ? res.body.map(toTx) : null;
}

export async function transferStatus(transferId) {
  const res = await api(`/transfers/${transferId}`);
  return res.ok ? { paid: !['CREATED', 'EXPIRED'].includes(res.body.status), label: labelOf(res.body.status) } : null;
}

// The phone can lose the connection after Stripe took the money. Ask our server before saying it failed, or they would pay twice.
export async function wasPaidAnyway(transferId) {
  for (let i = 0; i < 3; i++) {
    if ((await transferStatus(transferId))?.paid) return true;
    await new Promise((done) => setTimeout(done, 1500));
  }
  return false;
}

// Makes the transfer before any card is charged, and stops if the price moved since the screen was shown.
export async function prepareTransfer(recipient, totalUsd) {
  const shownCents = Math.round(totalUsd * 100);
  if (!API_URL) return { ok: true, transferId: null, amountCents: shownCents };
  const made = await startTransfer(recipient, Crypto.randomUUID());
  if (!made.ok) return { ok: false, message: made.body.error || 'Could not start the transfer.' };
  // one cent of slack: the app and server round the same sum with different float maths
  if (made.body.totalCents > shownCents + 1) return { ok: false, message: 'The rate or fee just changed. Check the new total and try again.' };
  // The total can stay the same while the rate drops, so what they receive is compared too.
  if (made.body.receiveGmd < recipient.receiveGmd) return { ok: false, message: 'The rate just changed. Check what they receive and try again.' };
  return { ok: true, transferId: made.body.id, amountCents: made.body.totalCents };
}
