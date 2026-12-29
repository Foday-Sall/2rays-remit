// Stripe's own PaymentSheet: cards only, including cards in Apple Pay and Google Pay. Without a backend
// (API_URL empty) the sheet still collects and checks the card, then the send goes ahead as a demo.
import { initPaymentSheet, presentPaymentSheet, confirmPaymentSheetPayment } from '@stripe/stripe-react-native';
import { colors } from '../theme';

import { API_URL, STRIPE_KEY } from './config';
import { createIntent, prepareTransfer, wasPaidAnyway } from './transfers';

export { API_URL, STRIPE_KEY };
export { transferStatus } from './transfers';
export const paymentsAreLive = Boolean(API_URL && STRIPE_KEY);
const testEnv = STRIPE_KEY.startsWith('pk_test');

// The phone's sheet opens quickly by itself; only the web has something to load ahead.
export const warmUpPayments = () => undefined;

let sending = null;

// A second tap while a send is running gets the same result instead of starting another transfer.
export function payWithStripe(recipient, totalUsd, label) {
  if (!sending) sending = sendOnce(recipient, totalUsd, label).finally(() => { sending = null; });
  return sending;
}

async function sendOnce(recipient, totalUsd, label) {
  if (!STRIPE_KEY) return { ok: false, message: 'Payments are not set up in this build.' };
  const prepared = await prepareTransfer(recipient, totalUsd);
  if (!prepared.ok) return prepared;
  const { transferId, amountCents } = prepared;
  const init = await initPaymentSheet({
    merchantDisplayName: '2Rays Remit',
    customFlow: true, // collect first, charge in a second step, so the demo works without a server
    intentConfiguration: {
      mode: { amount: amountCents, currencyCode: 'USD' },
      paymentMethodTypes: ['card'],
      confirmHandler: (paymentMethod, _save, done) => createIntent(transferId, paymentMethod.id, done),
    },
    applePay: { merchantCountryCode: 'US' },
    googlePay: { merchantCountryCode: 'US', currencyCode: 'USD', testEnv },
    primaryButtonLabel: `Pay ${label}`,
    returnURL: 'com.tworays.remit://stripe-redirect',
    style: 'alwaysLight',
    appearance: { colors: { primary: colors.blue }, shapes: { borderRadius: 14 }, primaryButton: { shapes: { borderRadius: 28 } } },
  });
  if (init.error) return { ok: false, message: init.error.message };

  const picked = await presentPaymentSheet();
  if (picked.error) return picked.error.code === 'Canceled' ? { ok: false, canceled: true } : { ok: false, message: picked.error.message };
  if (!picked.paymentOption) return { ok: false, canceled: true };
  if (!API_URL) return { ok: true, demo: true, method: picked.paymentOption.label };

  const paid = await confirmPaymentSheetPayment();
  if (paid.error?.code === 'Canceled') return { ok: false, canceled: true };
  if (paid.error && (paid.error.declineCode || !(await wasPaidAnyway(transferId)))) return { ok: false, message: paid.error.message };
  return { ok: true, method: picked.paymentOption.label, transferId };
}
