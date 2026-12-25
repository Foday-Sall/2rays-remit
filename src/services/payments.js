// Stripe's own PaymentSheet: card, Apple Pay, Google Pay and Cash App Pay only. Without a backend
// (API_URL empty) the sheet still collects and checks the card, then the send goes ahead as a demo.
import { initPaymentSheet, presentPaymentSheet, confirmPaymentSheetPayment } from '@stripe/stripe-react-native';
import { colors } from '../theme';

import { API_URL, STRIPE_KEY } from './config';
import * as Crypto from 'expo-crypto';
import { api } from './api';

export { API_URL, STRIPE_KEY };
export const paymentsAreLive = Boolean(API_URL && STRIPE_KEY);
const testEnv = STRIPE_KEY.startsWith('pk_test');

// The server prices the transfer and owns the amount; the app only says who gets it.
function startTransfer({ sendUsd, channel, phone, accountNumber, recipientName }, clientKey) {
  const bank = channel === 'bank';
  return api('/transfers', {
    method: 'POST',
    headers: { 'Idempotency-Key': clientKey },
    body: {
      sendUsd, channel, recipientName,
      ...(bank ? { accountNumber } : { phoneNumber: `+220${String(phone).replace(/\D/g, '').replace(/^220/, '')}` }),
    },
  });
}

async function createIntent(transferId, paymentMethodId, done) {
  const res = await api(`/transfers/${transferId}/payment-intent`, { method: 'POST', body: { paymentMethodId } });
  if (res.ok) return done({ clientSecret: res.body.clientSecret });
  const message = res.body.error || 'Could not reach the payment server.';
  done({ error: { code: 'Failed', message, localizedMessage: message } }); // Android displays localizedMessage
}

// Stripe sometimes fails without a message. Naming the step and code keeps the cause findable.
function failed(step, error) {
  const code = error.stripeErrorCode || error.declineCode || error.code || 'no code';
  return { ok: false, message: error.localizedMessage || error.message || `Payment failed at ${step} (${code}).` };
}

// What a transfer's server status means to the person who sent it.
const STATUS_LABELS = { DELIVERED: 'Completed', PAYOUT_FAILED: 'Refund on the way', REFUNDED: 'Refunded' };

export async function transferStatus(transferId) {
  const res = await api(`/transfers/${transferId}`);
  return res.ok ? { paid: !['CREATED', 'EXPIRED'].includes(res.body.status), label: STATUS_LABELS[res.body.status] || 'On its way' } : null;
}

// The phone can lose the connection after Stripe took the money. Ask our server before saying it failed, or they would pay twice.
async function wasPaidAnyway(transferId) {
  for (let i = 0; i < 3; i++) {
    if ((await transferStatus(transferId))?.paid) return true;
    await new Promise((done) => setTimeout(done, 1500));
  }
  return false;
}

let sending = null;

// A second tap while a send is running gets the same result instead of starting another transfer.
export function payWithStripe(recipient, totalUsd, label) {
  if (!sending) sending = sendOnce(recipient, totalUsd, label).finally(() => { sending = null; });
  return sending;
}

async function sendOnce(recipient, totalUsd, label) {
  if (!STRIPE_KEY) return { ok: false, message: 'Payments are not set up in this build.' };
  let amountCents = Math.round(totalUsd * 100);
  let transferId = null;
  if (API_URL) {
    const made = await startTransfer(recipient, Crypto.randomUUID());
    if (!made.ok) return { ok: false, message: made.body.error || 'Could not start the transfer.' };
    transferId = made.body.id;
    // The price moved after the screen was shown: stop before Stripe, so nobody pays a total they did not see.
    // one cent of slack: the app and server round the same sum with different float maths
    if (made.body.totalCents > Math.round(totalUsd * 100) + 1) return { ok: false, message: 'The rate or fee just changed. Check the new total and try again.' };
    // The total can stay the same while the rate drops, so what they receive is compared too.
    if (made.body.receiveGmd < recipient.receiveGmd) return { ok: false, message: 'The rate just changed. Check what they receive and try again.' };
    amountCents = made.body.totalCents;
  }
  const init = await initPaymentSheet({
    merchantDisplayName: '2Rays Remit',
    customFlow: true, // collect first, charge in a second step, so the demo works without a server
    intentConfiguration: {
      mode: { amount: amountCents, currencyCode: 'USD' },
      paymentMethodTypes: ['card', 'cashapp'],
      confirmHandler: (paymentMethod, _save, done) => createIntent(transferId, paymentMethod.id, done),
    },
    applePay: { merchantCountryCode: 'US' },
    googlePay: { merchantCountryCode: 'US', currencyCode: 'USD', testEnv },
    primaryButtonLabel: `Pay ${label}`,
    returnURL: 'com.tworays.remit://stripe-redirect',
    style: 'alwaysLight',
    appearance: { colors: { primary: colors.blue }, shapes: { borderRadius: 14 }, primaryButton: { shapes: { borderRadius: 28 } } },
  });
  if (init.error) return failed('setup', init.error);

  const picked = await presentPaymentSheet();
  if (picked.error) return picked.error.code === 'Canceled' ? { ok: false, canceled: true } : failed('card entry', picked.error);
  if (!picked.paymentOption) return { ok: false, canceled: true };
  if (!API_URL) return { ok: true, demo: true, method: picked.paymentOption.label };

  const paid = await confirmPaymentSheetPayment();
  if (paid.error?.code === 'Canceled') return { ok: false, canceled: true };
  if (paid.error && (paid.error.declineCode || !(await wasPaidAnyway(transferId)))) return failed('charge', paid.error);
  return { ok: true, method: picked.paymentOption.label, transferId };
}
