import { api } from '../lib/api.js';
import { render } from '../lib/app.js';
import { ask } from '../lib/dialog.js';
import { el, toast } from '../lib/dom.js';
import { when } from '../lib/format.js';

export async function rates() {
  const p = await api('/admin/api/pricing');
  const percent = (f) => +(f * 100).toFixed(3);
  const fields = [
    ['rate', 'Exchange rate (dalasi for $1)', p.rate], ['feePercent', 'Our fee %', percent(p.profitPct)],
    ['stripePercent', 'Stripe cost %', percent(p.stripePct)], ['stripeFlat', 'Stripe fixed cost $', p.stripeFlatUsd],
    ['payoutPercent', 'Waychit cost %', percent(p.payoutPct)], ['maxPayoutGmd', 'Largest hand-made payout (dalasi)', p.maxPayoutGmd],
    ['codesPerAddress', 'Codes per email or number in an hour', p.codesPerAddress], ['codesPerHour', 'Codes in total in an hour', p.codesPerHour],
  ];
  const limits = [['minUsd', 'Smallest send $', p.minUsd], ['maxUsd', 'Largest send $', p.maxUsd], ['dailyUsd', 'Most in 24 hours $', p.dailyUsd], ['monthlyUsd', 'Most in 30 days $', p.monthlyUsd]];
  const block = el('input', { id: 'r-block', type: 'checkbox', checked: p.blockOnDispute });
  const inputs = Object.fromEntries([...fields, ...limits].map(([key, , value]) => [key, el('input', { id: `r-${key}`, type: 'number', step: 'any', required: true, value })]));
  const box = ([key, label]) => el('div', { className: key === 'rate' ? 'wide' : '' }, el('label', { htmlFor: `r-${key}` }, label), inputs[key]);
  const submit = el('button', { className: 'btn primary', type: 'submit' }, 'Save');
  const form = el('form', { className: 'card form two' },
    el('h2', { className: 'wide' }, 'Rate and fees'), fields.map(box),
    el('h2', { className: 'wide' }, 'Limits for every customer'), limits.map(box),
    el('div', { className: 'wide muted' }, 'To give one person a different limit, open them in Customers and press Change limits.'),
    el('label', { className: 'wide check', htmlFor: 'r-block' }, block, 'Stop a customer from sending when they dispute a payment'),
    el('div', { className: 'wide' }, submit), el('div', { className: 'wide muted' }, `Last changed ${when(p.updatedAt)}`));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!(await ask('Change the live settings?', `Customers get them at once. $1 = D ${inputs.rate.value}, our fee ${inputs.feePercent.value}%, up to $${inputs.maxUsd.value} a send, $${inputs.dailyUsd.value} in 24 hours and $${inputs.monthlyUsd.value} in 30 days.`, { yes: 'Save' }))) return;
    submit.disabled = true;
    try { await api('/admin/api/pricing', 'PUT', { ...Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])), blockOnDispute: block.checked }); toast('Saved'); await render(); }
    catch (err) { toast(err.message, true); submit.disabled = false; }
  });
  return form;
}
