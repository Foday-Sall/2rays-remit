// Web payments: Stripe's Payment Element in a sheet, with the same steps as the phone's PaymentSheet.
// Card (and the Apple Pay / Google Pay cards a browser offers). Card numbers go straight to Stripe.
// The form is built out of sight while the person reviews the transfer, so it is there when they tap Pay.
import { loadStripe } from '@stripe/stripe-js/pure';
import { colors } from '../../../src/theme';
import { LAPTOP, SIDE } from '../../../src/platform/window';
import { API_URL, STRIPE_KEY } from '../../../src/services/config';
import { createIntent, prepareTransfer, wasPaidAnyway } from '../../../src/services/transfers';
import { el, sheet } from '../platform/dom';

export { API_URL, STRIPE_KEY };
export { transferStatus } from '../../../src/services/transfers';
export const paymentsAreLive = Boolean(API_URL && STRIPE_KEY);

const LOAD_FAILED = 'Could not load the secure payment form. Check your connection.';

let stripeLoading = null;
const getStripe = () => {
  // A failed load (offline, blocked) is forgotten, so the next tap tries again.
  stripeLoading = stripeLoading || loadStripe(STRIPE_KEY).catch(() => { stripeLoading = null; return null; });
  return stripeLoading;
};

// Grey bars in the shape of the card form, shown until Stripe has drawn it.
function placeholder() {
  const bar = (style) => el('div', `height:46px;border-radius:14px;background:#EDF1F8;${style}`);
  const pair = el('div', 'display:flex;gap:12px');
  pair.append(bar('flex:1'), bar('flex:1'));
  const box = el('div', 'position:absolute;inset:0;display:flex;flex-direction:column;gap:22px;padding-top:22px;background:#fff');
  box.append(bar(''), pair, bar(''));
  box.animate?.([{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], { duration: 1300, iterations: Infinity });
  return box;
}

function buildForm(amountCents, label) {
  let stripe = null;
  let elements = null;
  let ready = false; // Stripe has drawn the card form
  let busy = false;
  let loadError = null;
  let transfer = null; // what our server made for this tap
  let finish = null; // set while the sheet is open

  // Laptops and tablets have room for a larger form that reads from an arm's length.
  const big = window.innerWidth >= 700 && window.innerHeight >= 600;
  const card = el('div', '');
  const waiting = placeholder();
  const holder = el('div', `position:relative;min-height:${big ? 300 : 240}px`);
  holder.append(card, waiting);
  const error = el('p', `color:${colors.brandRed};margin:10px 0 0;font-size:14px;text-align:center`);
  const pay = el('button', `width:100%;height:${big ? 64 : 56}px;border:0;border-radius:32px;margin-top:${big ? 24 : 14}px;background:${colors.blue};color:#fff;font:700 ${big ? 20 : 17}px GTWalsheimBold,sans-serif;cursor:pointer;transition:opacity .2s`, `Pay ${label}`);
  const cancel = el('button', 'width:100%;border:0;background:none;padding:14px;color:#6B7280;font:16px GTWalsheimRegular,sans-serif;cursor:pointer', 'Cancel');
  const close = sheet([el('h2', `margin:0 0 ${big ? 24 : 14}px;font:700 ${big ? 28 : 20}px GTWalsheimBold,sans-serif`, 'Pay securely'), holder, error, pay, cancel],
    () => !busy && done({ ok: false, canceled: true }), { center: window.innerWidth > 600, width: big ? 600 : 480, padding: big ? '36px 40px 20px' : '22px 20px', left: window.innerWidth >= LAPTOP ? SIDE : 0, hidden: true });

  const refresh = () => {
    pay.disabled = busy || !ready || !transfer;
    pay.style.opacity = pay.disabled && !busy ? '0.5' : '1';
    pay.textContent = busy ? 'Paying...' : `Pay ${label}`;
  };
  const done = (result) => {
    const tell = finish;
    finish = null;
    busy = false;
    transfer = null;
    // Cancelling only hides the form, so coming back is instant and the card is still typed in.
    if (result.canceled) close.hide(); else drop();
    tell?.(result);
  };
  const fail = (message) => { busy = false; error.textContent = message; refresh(); };
  const cannotLoad = () => { loadError = LOAD_FAILED; if (finish) done({ ok: false, message: LOAD_FAILED }); };
  refresh();

  getStripe().then((loaded) => {
    if (!loaded) return cannotLoad();
    stripe = loaded;
    elements = stripe.elements({
      mode: 'payment', amount: transfer?.amountCents || amountCents, currency: 'usd', allowedPaymentMethodTypes: ['card'], paymentMethodCreation: 'manual',
      appearance: { variables: { colorPrimary: colors.blue, borderRadius: '14px', ...(big && { fontSizeBase: '18px', spacingUnit: '5px' }) } },
    });
    // Link adds bank and pay-later choices that our server does not accept
    const element = elements.create('payment', { wallets: { link: 'never' }, layout: { type: 'tabs', defaultCollapsed: false } });
    element.on('ready', () => { ready = true; waiting.remove(); holder.style.minHeight = ''; refresh(); });
    element.on('loaderror', cannotLoad);
    element.mount(card);
    return undefined;
  });

  cancel.onclick = () => !busy && done({ ok: false, canceled: true });
  pay.onclick = async () => {
    if (busy || pay.disabled) return undefined;
    const { transferId } = transfer;
    busy = true;
    error.textContent = '';
    refresh();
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

  return {
    amountCents,
    close,
    failed: () => Boolean(loadError),
    // Shows the form at once. Our server makes the transfer meanwhile, and Pay unlocks when it has.
    open(preparing) {
      return new Promise((resolve) => {
        finish = resolve;
        error.textContent = '';
        refresh();
        close.show();
        preparing.then((made) => {
          if (finish !== resolve) return; // cancelled meanwhile
          if (!made.ok) { done(made); return; }
          transfer = made;
          elements?.update({ amount: made.amountCents }); // the server's total can differ by a cent of rounding
          refresh();
        }, () => finish === resolve && done({ ok: false, message: 'Could not start the transfer. Check your connection and try again.' }));
      });
    },
  };
}

let form = null;
const drop = () => { form?.close(); form = null; };
function formFor(totalUsd, label) {
  const cents = Math.round(totalUsd * 100);
  if (!form || form.amountCents !== cents || form.failed()) { drop(); form = buildForm(cents, label); }
  return form;
}

let sending = null;

// Called before the person taps Pay: without a total it only fetches Stripe, with one it builds the form.
// Returns the clean-up for the screen that asked.
export function warmUpPayments(totalUsd, label) {
  if (!STRIPE_KEY || sending) return undefined;
  if (!totalUsd) { getStripe(); return undefined; }
  formFor(totalUsd, label);
  return () => { if (!sending) drop(); };
}

// A second tap while a send is running gets the same result instead of starting another transfer.
export function payWithStripe(recipient, totalUsd, label) {
  if (!STRIPE_KEY) return Promise.resolve({ ok: false, message: 'Payments are not set up in this build.' });
  if (!sending) sending = formFor(totalUsd, label).open(prepareTransfer(recipient, totalUsd)).finally(() => { sending = null; });
  return sending;
}
