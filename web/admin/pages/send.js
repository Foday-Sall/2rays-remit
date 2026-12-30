import { api } from '../lib/api.js';
import { render } from '../lib/app.js';
import { ask } from '../lib/dialog.js';
import { el, toast } from '../lib/dom.js';
import { gmd, usd, when } from '../lib/format.js';
import { badge } from '../lib/marks.js';
import { PAID_BY, STATUS, WALLETS } from '../lib/words.js';

let payoutId = crypto.randomUUID();

// Zelle cannot tell our server that money arrived, so the admin looks in their bank app and types it in.
export async function send() {
  const [rows, price] = await Promise.all([api('/admin/api/payouts'), api('/admin/api/pricing')]);
  const field = (label, input, wide) => el('div', { className: wide ? 'wide' : '' }, el('label', { htmlFor: input.id }, label), input);
  const channel = el('select', { id: 'p-channel' }, ['wave', 'afrimoney', 'qmoney', 'yonna', 'aps'].map((c) => el('option', { value: c }, WALLETS[c])));
  const phone = el('input', { id: 'p-phone', inputMode: 'numeric', required: true, placeholder: '83 or 87 and 7 more digits', maxLength: 13 });
  const amount = el('input', { id: 'p-amount', type: 'number', min: 1, step: 1, required: true, inputMode: 'numeric' });
  const name = el('input', { id: 'p-name', maxLength: 100 });
  const note = el('input', { id: 'p-note', maxLength: 200 });
  const paidBy = el('select', { id: 'p-paid' }, [['', 'Not paid, I am sending my own money'], ['zelle', 'Zelle'], ['cash', 'Cash'], ['other', 'Another way']].map(([value, label]) => el('option', { value }, label)));
  const dollars = el('input', { id: 'p-dollars', type: 'number', min: 1, step: '0.01', inputMode: 'decimal' });
  const sender = el('input', { id: 'p-sender', maxLength: 100 });
  const proof = el('input', { id: 'p-proof', maxLength: 80, autocomplete: 'off' });
  const proofLabel = el('label', { htmlFor: 'p-proof' });
  const hint = el('div', { className: 'wide muted', role: 'status' });
  const direct = [field('Dollars you received', dollars), field('Who paid you', sender), el('div', { className: 'wide' }, proofLabel, proof), hint];
  const showDirect = () => {
    const on = !!paidBy.value;
    direct.forEach((part) => { part.hidden = !on; });
    dollars.required = sender.required = on;
    proof.required = paidBy.value === 'zelle';
    proofLabel.textContent = paidBy.value === 'zelle' ? 'Zelle confirmation number (in your bank app)' : 'Receipt number (optional)';
    hint.textContent = paidBy.value === 'zelle' ? 'Check your bank app first: send only after the money is really in your account. An email or screenshot can be fake.' : '';
  };
  paidBy.addEventListener('change', showDirect);
  // The live rate, less our fee and Waychit's cost. No card was used, so no Stripe cost.
  dollars.addEventListener('input', () => {
    const cents = Math.round(Number(dollars.value) * 100);
    if (!(cents > 0)) return;
    amount.value = Math.floor((cents / 100 / (1 + price.profitPct + price.payoutPct)) * price.rate);
    amountNote.textContent = `At D ${price.rate} for $1, after our fee and Waychit's cost. You can change it.`;
  });
  const amountNote = el('div', { className: 'muted' });
  const amountField = field('Amount in dalasi', amount);
  amountField.append(amountNote);
  showDirect();
  const submit = el('button', { className: 'btn primary', type: 'submit' }, 'Review and send');
  const form = el('form', { className: 'card form two' },
    el('h2', { className: 'wide' }, 'Send money from the Waychit balance'),
    field('How were you paid?', paidBy, true), direct,
    field('Wallet', channel), field('Phone number', phone), amountField, field('Name of who receives it (optional)', name),
    field('Note for your records (optional)', note, true), el('div', { className: 'wide' }, submit));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const number = `+220${phone.value.replace(/\D/g, '').replace(/^220/, '')}`;
    if (!(await ask(`Send ${gmd(amount.value)}?`, `${WALLETS[channel.value]} · ${number}${name.value ? ` · ${name.value}` : ''}. ${paidBy.value ? `${sender.value} paid you $${Number(dollars.value).toFixed(2)} (${PAID_BY[paidBy.value]}). ` : ''}This moves real money.`, { yes: `Send ${gmd(amount.value)}` }))) return;
    submit.disabled = true;
    try {
      const p = await api('/admin/api/payouts', 'POST', { id: payoutId, channel: channel.value, phoneNumber: number, amountGmd: amount.value, recipientName: name.value, note: note.value,
        ...(paidBy.value && { paidBy: paidBy.value, receivedUsd: dollars.value, senderName: sender.value, paymentRef: proof.value }) });
      toast(p.status === 'failed' ? p.error : `Payout: ${(STATUS[p.status] || [p.status])[0]}`, p.status === 'failed');
      // "Not confirmed" keeps the same id, so trying again cannot pay twice.
      if (p.status !== 'unknown') { payoutId = crypto.randomUUID(); await render(); }
    } catch (err) { toast(err.message, true); }
    submit.disabled = false;
  });
  const past = (p) => el('div', { className: 'card' }, el('div', { className: 'row' },
    el('div', {}, el('b', {}, p.recipient_name || p.phone_number), ' ', badge(p.status),
      el('div', { className: 'muted' }, `${WALLETS[p.channel]} · ${p.phone_number} · ${when(p.created_at)}`),
      p.paid_by && el('div', { className: 'muted' }, [`${p.sender_name} paid ${usd(p.received_cents)}`, PAID_BY[p.paid_by], p.payment_ref].filter(Boolean).join(' · ')),
      el('div', { className: 'muted' }, [p.created_by, p.note, p.error].filter(Boolean).join(' · '))),
    el('div', { className: 'amount' }, gmd(p.amount_gmd))));
  return [form, rows.map(past)];
}
