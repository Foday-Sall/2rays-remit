import { api } from '../lib/api.js';
import { show, state } from '../lib/app.js';
import { el, empty } from '../lib/dom.js';
import { whole } from '../lib/format.js';
import { chips, filterBy, pager, pageStart } from '../lib/list.js';
import { face, meter, standing } from '../lib/marks.js';

export async function customers() {
  const [rows, all] = await Promise.all([api(`/admin/api/customers?${new URLSearchParams({ q: state.q, after: pageStart(), only: state.only })}`), api('/admin/api/pricing')]);
  const s = state.summary;
  const line = (c) => {
    const monthly = Number(c.monthly_usd ?? all.monthlyUsd), used = c.month_cents / 100;
    return el('button', { type: 'button', className: 'tr', onclick: () => show('customer', { id: c.id }) },
      el('span', { className: 'person-cell' }, face(c.name || c.email), el('span', { className: 'grow' }, el('b', {}, c.name || c.email), el('span', { className: 'muted' }, c.email))),
      el('span', {}, standing(c, monthly)),
      el('span', { className: 'use' }, el('b', {}, whole(used)), el('span', { className: 'muted' }, ` of ${whole(monthly)}`), meter(used / monthly, used >= monthly * 0.9)),
      el('span', { className: 'wide-only' }, String(c.transfers)), el('span', { className: 'wide-only' }, c.last_sent ? new Date(c.last_sent).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Never'), el('i', { className: 'chev' }));
  };
  return [
    chips('Which customers', [['', 'All', s.customers], ['ids', 'ID to review', s.ids], ['limits', 'Own limits', s.own_limits], ['stopped', 'Stopped', s.stopped]], state.only, filterBy('only')),
    rows.length ? el('div', { className: 'card table' }, el('div', { className: 'tr th' }, ['Customer', 'Status', 'Sent in 30 days', 'Transfers', 'Last sent', ''].map((h) => el('span', {}, h))), rows.map(line)) : empty('No customers found.'),
    pager(rows),
  ];
}
