import { initPaymentSheet, presentPaymentSheet, confirmPaymentSheetPayment } from '@stripe/stripe-react-native';
import { colors } from '../../theme';
import { STRIPE_KEY } from '../server/config';
import { cardMessage } from '../../utils/errorText';
import { createIntent, prepareTransfer, transferDone, wasPaidAnyway } from './transfers';

export { transferStatus } from './transfers';
const testEnv = STRIPE_KEY.startsWith('pk_test');

// The phone's sheet opens quickly by itself; only the web has something to load ahead.
export const warmUpPayments = () => undefined;

let sending = null;

// A second tap while a send is running gets the same result instead of starting another transfer.
export function payWithStripe(recipient, totalUsd, label) {
  if (!sending) sending = sendOnce(recipient, totalUsd, label).then((r) => { if (r.ok) transferDone(); return r; }).finally(() => { sending = null; });
  return sending;
}

async function sendOnce(recipient, totalUsd, label) {
  if (!STRIPE_KEY) return { ok: false, message: 'Payments are not set up in this build.' };
  const prepared = await prepareTransfer(recipient, totalUsd);
  if (!prepared.ok) return prepared;
  const { transferId, amountCents } = prepared;
  if (prepared.paid) return { ok: true, transferId };
  let refused = null; // our own server's words
  const init = await initPaymentSheet({
    merchantDisplayName: '2Rays Remit',
    customFlow: true, // collect the card first, charge in a second step
    intentConfiguration: {
      mode: { amount: amountCents, currencyCode: 'USD' },
      paymentMethodTypes: ['card'],
      confirmHandler: (paymentMethod, _save, done) => createIntent(transferId, paymentMethod.id, (r) => { refused = r.error?.message; done(r); }),
    },
    link: { display: 'never' }, // Link can add bank and pay-later choices
    applePay: { merchantCountryCode: 'US' },
    googlePay: { merchantCountryCode: 'US', currencyCode: 'USD', testEnv },
    primaryButtonLabel: `Pay ${label}`,
    returnURL: 'com.tworays.remit://stripe-redirect',
    style: 'alwaysLight',
    appearance: { colors: { primary: colors.blue }, shapes: { borderRadius: 14 }, primaryButton: { shapes: { borderRadius: 28 } } },
  });
  if (init.error) return { ok: false, message: 'Could not open the payment form. Try again.' };

  const picked = await presentPaymentSheet();
  if (picked.error) return picked.error.code === 'Canceled' ? { ok: false, canceled: true } : { ok: false, message: cardMessage(picked.error) };
  if (!picked.paymentOption) return { ok: false, canceled: true };

  const paid = await confirmPaymentSheetPayment();
  if (paid.error?.code === 'Canceled') return { ok: false, canceled: true };
  if (paid.error && (paid.error.declineCode || !(await wasPaidAnyway(transferId)))) return { ok: false, message: refused || cardMessage(paid.error) };
  return { ok: true, method: picked.paymentOption.label, transferId };
}
