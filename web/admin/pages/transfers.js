import { api } from '../lib/api.js';
import { render, state } from '../lib/app.js';
import { ask } from '../lib/dialog.js';
import { act, el, empty, toast } from '../lib/dom.js';
import { gmd, ref, usd, when } from '../lib/format.js';
import { chips, filterBy, pager, pageStart } from '../lib/list.js';
import { badge } from '../lib/marks.js';
import { STATUS, WALLETS } from '../lib/words.js';

export async function transfers() {
  const rows = await api(`/admin/api/transfers?${new URLSearchParams({ status: state.status, q: state.q, after: pageStart() })}`);
  const filter = chips('Status', [['', 'All paid'], ['PAID', 'Waiting', state.summary.waiting], ['PAYOUT_PENDING', 'Sending', state.summary.sending], ['DELIVERED', 'Completed'], ['PAYOUT_FAILED', 'Refunding', state.summary.refunding], ['REFUNDED', 'Refunded']], state.status, filterBy('status'));

  const card = (t) => {
    const to = t.account_number || t.phone_number || '';
    const change = (path, body) => api(`/admin/api/transfers/${t.id}/${path}`, 'POST', body).then((r) => { toast(`${ref(t.id)}: ${(STATUS[r.status] || [r.status])[0]}`); return render(); });
    return el('div', { className: 'card' },
      el('div', { className: 'row' },
        el('div', {}, el('b', {}, t.recipient_name || to), ' ', badge(t.status),
          el('div', { className: 'muted' }, `${t.bank_name || WALLETS[t.channel] || t.channel} · ${to}`),
          el('div', { className: 'muted' }, `From ${t.sender || 'unknown'} · ${t.email || ''}`),
          el('div', { className: 'muted' }, `${ref(t.id)} · ${when(t.created_at)}${t.payout_id?.startsWith('manual:') ? ` · receipt ${t.payout_id.slice(7)}` : ''}`),
          t.status === 'PAID' && t.payout_error ? el('div', { className: 'muted' }, `Waychit said: ${t.payout_error.slice(0, 120)}`) : null),
        el('div', { className: 'amount' }, gmd(t.receive_gmd), el('div', { className: 'muted' }, `paid ${usd(t.total_cents)}`))),
      t.status === 'PAID' && el('div', { className: 'actions' },
        act('Send with Waychit', async () => { if (await ask(`Send ${gmd(t.receive_gmd)}?`, `${WALLETS[t.channel] || t.channel} · ${to}`, { yes: 'Send' })) await change('send'); }, 'primary'),
        act('I sent it myself', async () => {
          const reference = await ask('Mark as completed', `Only after ${gmd(t.receive_gmd)} has reached ${to} from your own wallet app. The customer is told it was delivered.`, { yes: 'Mark completed', input: 'Receipt or transaction number' });
          if (reference) await change('sent-by-hand', { reference });
        }),
        act('Refund', async () => {
          const reason = await ask(`Refund ${usd(t.total_cents)}?`, 'The money goes back to the customer’s card. This cannot be undone.', { yes: 'Refund', danger: true, input: 'Why' });
          if (reason) await change('refund', { reason });
        }, 'danger')));
  };
  return [filter, rows.length ? rows.map(card) : empty('No transfers here.'), pager(rows)];
}
