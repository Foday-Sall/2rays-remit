// Web payments: Stripe's Payment Element in a bottom sheet, with the same steps as the phone's PaymentSheet.
// Card (and the Apple Pay / Google Pay cards a browser offers). Card numbers go straight to Stripe.
import { loadStripe } from '@stripe/stripe-js/pure';
import { colors } from '../theme';
import { API_URL, STRIPE_KEY } from './config';
import { createIntent, prepareTransfer, wasPaidAnyway } from './transfers';
import { el, sheet } from '../platform/dom';

export { API_URL, STRIPE_KEY };
export { transferStatus } from './transfers';
export const paymentsAreLive = Boolean(API_URL && STRIPE_KEY);

let stripeLoading = null;
const getStripe = () => {
  // A failed load (offline, blocked) is forgotten, so the next tap tries again.
  stripeLoading = stripeLoading || loadStripe(STRIPE_KEY).catch(() => { stripeLoading = null; return null; });
  return stripeLoading;
};

// Collects the card, then charges it. Resolves with the same result shape as the phone.
function collectAndPay(stripe, { amountCents, transferId, label }) {
  return new Promise((resolve) => {
    const elements = stripe.elements({
      mode: 'payment', amount: amountCents, currency: 'usd', allowedPaymentMethodTypes: ['card'], paymentMethodCreation: 'manual',
      appearance: { variables: { colorPrimary: colors.blue, borderRadius: '14px' } },
    });
    let busy = false;
    const card = el('div', 'min-height:220px');
    const error = el('p', `color:${colors.brandRed};margin:10px 0 0;font-size:14px;text-align:center`);
    const pay = el('button', `width:100%;height:56px;border:0;border-radius:28px;margin-top:14px;background:${colors.blue};color:#fff;font:700 17px GTWalsheimBold,sans-serif;cursor:pointer`, `Pay ${label}`);
    const cancel = el('button', 'width:100%;border:0;background:none;padding:14px;color:#6B7280;font:16px GTWalsheimRegular,sans-serif;cursor:pointer', 'Cancel');
    const close = sheet([el('h2', 'margin:0 0 14px;font:700 20px GTWalsheimBold,sans-serif', 'Pay securely'), card, error, pay, cancel], () => !busy && done({ ok: false, canceled: true }));
    const done = (result) => { close(); resolve(result); };
    const fail = (message) => { busy = false; pay.disabled = false; pay.textContent = `Pay ${label}`; error.textContent = message; };
    // Link adds bank and pay-later choices that our server does not accept
    elements.create('payment', { wallets: { link: 'never' } }).mount(card);
    cancel.onclick = () => !busy && done({ ok: false, canceled: true });
    pay.onclick = async () => {
      if (busy) return;
      busy = true;
      pay.disabled = true;
      pay.textContent = 'Paying...';
      error.textContent = '';
      try {
        const submitted = await elements.submit();
        if (submitted.error) return fail(submitted.error.message);
        const made = await stripe.createPaymentMethod({ elements });
        if (made.error) return fail(made.error.message);
        if (!API_URL) return done({ ok: true, demo: true, method: 'Card' });
        let clientSecret = null;
        let refused = null;
        await createIntent(transferId, made.paymentMethod.id, (r) => { clientSecret = r.clientSecret; refused = r.error; });
        if (refused) return fail(refused.message);
        const paid = await stripe.confirmPayment({
          clientSecret, confirmParams: { payment_method: made.paymentMethod.id, return_url: window.location.href }, redirect: 'if_required',
        });
        if (paid.error && (paid.error.decline_code || !(await wasPaidAnyway(transferId)))) return fail(paid.error.message);
        return done({ ok: true, method: 'Card', transferId });
      } catch (e) {
        // The connection can drop after Stripe took the money, so ask our server before saying it failed.
        if (API_URL && (await wasPaidAnyway(transferId).catch(() => false))) return done({ ok: true, method: 'Card', transferId });
        return fail('Something went wrong. Check your connection and try again.');
      }
    };
  });
}

let sending = null;

// A second tap while a send is running gets the same result instead of starting another transfer.
export function payWithStripe(recipient, totalUsd, label) {
  if (!sending) sending = sendOnce(recipient, totalUsd, label).finally(() => { sending = null; });
  return sending;
}

async function sendOnce(recipient, totalUsd, label) {
  if (!STRIPE_KEY) return { ok: false, message: 'Payments are not set up in this build.' };
  const stripe = await getStripe();
  if (!stripe) return { ok: false, message: 'Could not load the secure payment form. Check your connection.' };
  const prepared = await prepareTransfer(recipient, totalUsd);
  if (!prepared.ok) return prepared;
  return collectAndPay(stripe, { ...prepared, label });
}
