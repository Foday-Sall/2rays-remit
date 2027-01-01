// The form is built out of sight while the person reviews, so it is there when they tap Pay.
import { STRIPE_KEY } from '../../../../src/services/server/config';
import { prepareTransfer, transferDone } from '../../../../src/services/send/transfers';
import buildForm from './cardForm';
import { getStripe } from './stripeLoader';

export { transferStatus } from '../../../../src/services/send/transfers';

let form = null;
const drop = () => { form?.close(); form = null; };
function formFor(totalUsd, label) {
  const cents = Math.round(totalUsd * 100);
  if (!form || form.amountCents !== cents || form.failed()) { drop(); form = buildForm(cents, label, drop); }
  return form;
}

let sending = null;

// Without a total it only loads Stripe; with one it builds the form.
export function warmUpPayments(totalUsd, label) {
  if (!STRIPE_KEY || sending) return undefined;
  if (!totalUsd) { getStripe(); return undefined; }
  formFor(totalUsd, label);
  return () => { if (!sending) drop(); };
}

// A second tap while a send is running gets the same result instead of starting another transfer.
export function payWithStripe(recipient, totalUsd, label) {
  if (!STRIPE_KEY) return Promise.resolve({ ok: false, message: 'Payments are not set up in this build.' });
  if (!sending) sending = formFor(totalUsd, label).open(prepareTransfer(recipient, totalUsd)).then((r) => { if (r.ok) transferDone(); return r; }).finally(() => { sending = null; });
  return sending;
}
