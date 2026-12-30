import { api } from '../lib/api.js';
import { state } from '../lib/app.js';
import { act, el, empty } from '../lib/dom.js';
import { ref, usd, when } from '../lib/format.js';
import { chips, filterBy } from '../lib/list.js';
import { badge } from '../lib/marks.js';
import { REASONS, STATUS } from '../lib/words.js';

const CARDS = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', unionpay: 'UnionPay', jcb: 'JCB', diners: 'Diners' };
const cardName = (c) => { if (!c) return 'Card'; const [brand, last4] = c.split(' '); return `${CARDS[brand] || 'Card'}${last4 ? ` ending ${last4}` : ''}`; };
const WALLET_PAY = { apple_pay: 'Apple Pay', google_pay: 'Google Pay' };
const day = (s) => new Date(s).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const stripeLink = (path, test, label) => el('a', { className: 'btn', href: `https://dashboard.stripe.com/${test ? 'test/' : ''}${path}`, target: '_blank', rel: 'noopener noreferrer' }, label);

export async function payments() {
  const load = (after = '') => api(`/admin/api/payments?${new URLSearchParams({ filter: state.status, after })}`);
  const [balance, disputes, first] = await Promise.all([api('/admin/api/payments/balance'), api('/admin/api/payments/disputes'), load()]);
  const stat = (value, label) => el('div', { className: 'card tile still' }, el('b', {}, value), el('span', {}, label));
  const next = balance.payouts.find((p) => p.status === 'pending' || p.status === 'in_transit');
  const last = balance.payouts.find((p) => p.status === 'paid' || p.status === 'failed');
  const bank = next ? stat(usd(next.amountCents), `Arrives in your bank ${day(next.arrives)}`)
    : last ? stat(usd(last.amountCents), last.status === 'paid' ? `Last sent to your bank, ${day(last.arrives)}` : `Did not reach your bank: ${last.failure || 'ask Stripe'}`)
      : stat(usd(0), 'Nothing sent to your bank yet');

  const dispute = (d) => el('div', { className: 'card' },
    el('div', { className: 'row' },
      el('div', {}, el('b', {}, d.sender || d.email || 'Unknown customer'), ' ', badge(d.status), d.blocked ? [' ', el('span', { className: 'badge red' }, 'Blocked')] : null,
        el('div', { className: 'muted' }, REASONS[d.reason] || d.reason.replaceAll('_', ' ')),
        el('div', { className: 'muted' }, [d.transfer_id && `${ref(d.transfer_id)} (${(STATUS[d.transfer_status] || [d.transfer_status])[0]})`, when(d.created_at)].filter(Boolean).join(' · ')),
        d.due_by && d.status.endsWith('needs_response') ? el('div', {}, el('b', {}, `Reply before ${when(d.due_by)}`)) : null),
      el('div', { className: 'amount' }, usd(d.amount_cents))),
    el('div', { className: 'actions' }, stripeLink(`disputes/${encodeURIComponent(d.id)}`, balance.test, d.status.endsWith('needs_response') ? 'Send proof in Stripe' : 'Open in Stripe')));

  const card = (p) => el('div', { className: 'card' }, el('div', { className: 'row' },
    el('div', {}, el('b', {}, p.transfer?.sender || p.transfer?.email || 'No transfer found'), ' ',
      p.status === 'succeeded' ? el('span', { className: 'badge green' }, 'Paid') : badge(p.status),
      p.refundedCents ? [' ', el('span', { className: 'badge red' }, p.refundedCents === p.amountCents ? 'Refunded' : `${usd(p.refundedCents)} refunded`)] : null,
      p.disputed ? [' ', el('span', { className: 'badge red' }, 'Disputed')] : null,
      el('div', { className: 'muted' }, [cardName(p.card), WALLET_PAY[p.wallet]].filter(Boolean).join(' · ')),
      p.failure ? el('div', { className: 'muted' }, p.failure) : null,
      el('div', { className: 'muted' }, [p.transfer && `${ref(p.transfer.id)} (${(STATUS[p.transfer.status] || [p.transfer.status])[0]})`, when(p.createdAt)].filter(Boolean).join(' · '))),
    el('div', { className: 'amount' }, usd(p.amountCents), p.feeCents === null ? null : el('div', { className: 'muted' }, `Stripe took ${usd(p.feeCents)}`))));

  const filter = chips('Which payments', [['', 'All'], ['succeeded', 'Paid'], ['failed', 'Failed'], ['refunded', 'Refunded'], ['disputed', 'Disputed']], state.status, filterBy('status'));
  const list = el('div', {}, first.payments.length ? first.payments.map(card) : empty('No payments here.'));
  let after = first.next;
  const more = act('Show more', async () => { const page = await load(after); list.append(...page.payments.map(card)); after = page.next; more.hidden = !after; });
  more.hidden = !after;
  return [
    balance.test ? el('div', { className: 'card notice' }, 'Stripe is in test mode: these are test payments, no real money moved.') : null,
    el('div', { className: 'tiles' }, stat(usd(balance.availableCents), 'In Stripe, ready for your bank'), stat(usd(balance.pendingCents), 'In Stripe, still clearing'), bank),
    disputes.length ? [el('h2', { className: 'section' }, 'Disputes'), disputes.map(dispute)] : null,
    el('div', { className: 'filters section' }, el('h2', {}, 'Payments'), filter), list, el('div', { className: 'pager' }, more),
  ].flat(3);
}
