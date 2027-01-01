import * as Crypto from 'expo-crypto';
import { api } from '../server/api';
import { WALLETS } from '../../utils/providers';
import { displayPhone } from '../../utils/phone';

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

// The server holds a price for 30 minutes.
const TRY_AGAIN_MS = 25 * 60_000;
let unfinished = null;
export const transferDone = () => { unfinished = null; };

export async function createIntent(transferId, paymentMethodId, done) {
  const res = await api(`/transfers/${transferId}/payment-intent`, { method: 'POST', body: { paymentMethodId } });
  if (res.ok) {
    if (unfinished) unfinished.opened = true;
    return done({ clientSecret: res.body.clientSecret });
  }
  // Nothing could be charged yet, so the next try may start clean.
  if (!unfinished?.opened) transferDone();
  done({ error: { code: 'Failed', message: res.body.error || 'Could not reach the payment server.' } });
}

const STATUS_LABELS = { DELIVERED: 'Completed', PAYOUT_FAILED: 'Refund on the way', REFUNDED: 'Refunded' };

const labelOf = (status) => STATUS_LABELS[status] || 'On its way';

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

// Null when the server cannot be reached.
export async function fetchHistory() {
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

// Trying the same send again continues the same transfer, so a payment that went through unseen is not taken twice.
async function startOrContinue(recipient, totalUsd) {
  const what = JSON.stringify([recipient, totalUsd]);
  // The same send to the same person, whatever the price is now.
  const who = JSON.stringify([recipient.channel, recipient.phone, recipient.accountNumber, recipient.sendUsd]);
  const fresh = () => ({ what, who, key: Crypto.randomUUID(), at: Date.now() });
  if (unfinished?.what !== what) {
    if (unfinished?.opened && unfinished.who === who) {
      const before = await transferStatus(unfinished.id);
      if (!before) return { ok: false, body: { error: 'Could not check your last try. Check your connection and try again.' } };
      if (before.paid) return { ok: true, body: { id: unfinished.id, status: 'PAID' } };
    }
    unfinished = fresh();
  }
  const made = await startTransfer(recipient, unfinished.key);
  if (made.ok) unfinished.id = made.body.id;
  // Only a transfer that was never paid may be replaced by a new one.
  const { status } = made.body;
  const over = status === 'EXPIRED' || ((!status || status === 'CREATED') && Date.now() - unfinished.at > TRY_AGAIN_MS);
  if (!made.ok || !over) return made;
  unfinished = fresh();
  const next = await startTransfer(recipient, unfinished.key);
  if (next.ok) unfinished.id = next.body.id;
  return next;
}

// Makes the transfer before any card is charged, and stops if the price moved since the screen was shown.
export async function prepareTransfer(recipient, totalUsd) {
  const shownCents = Math.round(totalUsd * 100);
  const made = await startOrContinue(recipient, totalUsd);
  if (!made.ok) return { ok: false, message: made.body.error || 'Could not start the transfer.' };
  if (!['CREATED', undefined].includes(made.body.status)) return { ok: true, paid: true, transferId: made.body.id };
  if (made.body.totalCents > shownCents + 1 || made.body.receiveGmd < recipient.receiveGmd) transferDone();
  // one cent of slack: the app and the server round differently
  if (made.body.totalCents > shownCents + 1) return { ok: false, message: 'The rate or fee just changed. Check the new total and try again.' };
  // The total can stay the same while the rate drops, so what they receive is compared too.
  if (made.body.receiveGmd < recipient.receiveGmd) return { ok: false, message: 'The rate just changed. Check what they receive and try again.' };
  return { ok: true, transferId: made.body.id, amountCents: made.body.totalCents };
}
