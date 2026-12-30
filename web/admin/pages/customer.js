import { bars } from '../charts.js';
import { api } from '../lib/api.js';
import { render, show, state } from '../lib/app.js';
import { DONE, noteOf } from '../lib/changes.js';
import { ask, photo, zoom } from '../lib/dialog.js';
import { $, act, el, toast } from '../lib/dom.js';
import { dayName, minutesBehind, place, round, usd, when, whole } from '../lib/format.js';
import { lineIcon, withIcon } from '../lib/lineIcons.js';
import { chips } from '../lib/list.js';
import { badge, face, meter, outcome, standing, title } from '../lib/marks.js';
import { REASONS } from '../lib/words.js';

export async function customer() {
  const [c, all] = await Promise.all([api(`/admin/api/customers/${encodeURIComponent(state.id)}?offset=${minutesBehind()}`), api('/admin/api/pricing')]);
  const name = c.name || c.email, path = `/admin/api/customers/${encodeURIComponent(c.id)}`, l = c.limits, own = c.max_usd || c.daily_usd || c.monthly_usd;
  const limitsButton = withIcon(act('Change limits', async () => {
    const typed = await ask(`Limits for ${name}`, 'Only for this person. Leave a box empty to use the same as everyone.', { yes: 'Save limits', fields: [
      ['maxUsd', 'Most in one send', c.max_usd && +c.max_usd, `Same as everyone, ${whole(all.maxUsd)}`, [100, 200, 500]],
      ['dailyUsd', 'Most in 24 hours', c.daily_usd && +c.daily_usd, `Same as everyone, ${whole(all.dailyUsd)}`], ['monthlyUsd', 'Most in 30 days', c.monthly_usd && +c.monthly_usd, `Same as everyone, ${whole(all.monthlyUsd)}`]] });
    if (!typed) return;
    await api(`${path}/limits`, 'PUT', typed);
    toast('Limits saved');
    await render();
  }, 'primary'), 'limit');
  const stopButton = withIcon(c.blocked
    ? act('Allow sending', async () => { if (await ask(`Let ${name} send again?`, 'They can send as soon as you confirm.', { yes: 'Allow sending' })) { await api(`${path}/unblock`, 'POST'); toast(`${name} can send again`); await render(); } })
    : act('Stop sending', async () => {
      const reason = await ask(`Stop ${name} from sending?`, 'They can still sign in and see old transfers. They cannot send money until you allow it again.', { yes: 'Stop sending', danger: true, input: 'Why? Only admins see this' });
      if (reason) { await api(`${path}/block`, 'POST', { reason }); toast(`${name} cannot send now`); await render(); }
    }, 'danger'), c.blocked ? 'check' : 'stop');
  const idButton = c.kyc && withIcon(act('See ID', async () => {
    const src = (which) => `/admin/api/kyc/${encodeURIComponent(c.id)}/${which}`;
    $('dialog').replaceChildren(el('h2', {}, `ID of ${name}`), el('div', { className: 'photos' }, [['id', 'ID document'], ['selfie', 'Selfie']].map(([which, alt]) => photo(src(which), alt, () => { $('dialog').close(); zoom(src(which), alt); }))),
      el('form', { method: 'dialog', className: 'actions' }, el('button', { className: 'btn' }, 'Close')));
    $('dialog').showModal();
  }), 'id');

  const limit = (label, used, most) => el('div', { className: 'limit' }, el('div', { className: 'between' }, el('span', {}, label), el('span', {}, el('b', {}, whole(used / 100)), el('span', { className: 'muted' }, ` of ${whole(most / 100)}`))), meter(used / most, used >= most * 0.9));
  const line = (at, name_, text, note, end) => ({ at, node: () => el('div', {}, lineIcon(name_), el('span', { className: 'grow' }, el('b', {}, text), el('span', { className: 'muted' }, [when(at), note].filter(Boolean).join(', '))), end || null) });
  const sent = c.history.transfers.map((t) => ['CREATED', 'EXPIRED'].includes(t.status)
    ? line(t.created_at, 'plane', `Started ${whole(t.send_cents / 100)} to ${t.recipient}`, 'did not pay', outcome(t.status)) : line(t.created_at, 'plane', `Sent ${whole(t.send_cents / 100)} to ${t.recipient}`, place(t), outcome(t.status)));
  const changed = [
    ...c.history.changes.map((a) => { const [text, mark] = DONE[a.action] || [a.action, 'limit']; return line(a.created_at, mark, text, [noteOf(a), `by ${a.admin_email}`].filter(Boolean).join(', ')); }),
    ...c.history.disputes.map((d) => line(d.created_at, 'stop', `Disputed ${usd(d.amount_cents)}`, REASONS[d.reason] || d.reason, badge(d.status))),
    c.submitted_at && line(c.submitted_at, 'id', 'Sent their ID', ''), c.joined && line(c.joined, 'join', 'Joined', ''),
  ].filter(Boolean);
  const history = el('div', { className: 'card' });
  const drawHistory = () => {
    const lines = (state.part === 'sent' ? sent : state.part === 'changed' ? changed : [...sent, ...changed]).sort((a, b) => new Date(b.at) - new Date(a.at));
    history.replaceChildren(el('div', { className: 'between wrap' }, title('History'), chips('History', [['', 'All'], ['sent', 'Transfers'], ['changed', 'Changes']], state.part, (part) => { state.part = part; drawHistory(); })),
      lines.length ? el('div', { className: 'lines history' }, lines.slice(0, 50).map((x) => x.node())) : el('div', { className: 'none' }, 'Nothing here yet'),
      sent.length === 50 ? el('div', { className: 'pager' }, el('button', { className: 'btn', type: 'button', onclick: () => show('transfers', { q: c.email }) }, 'See all transfers')) : '');
  };
  drawHistory();
  const month = (m, options) => dayName(`${m}-01`, options);
  return [
    el('div', { className: 'card lime person' }, face(name, true),
      el('div', { className: 'grow' }, el('div', { className: 'chips' }, standing({ ...c, month_cents: l.monthCents }, l.monthlyCents / 100), c.kyc === 'approved' && el('span', { className: 'badge' }, 'ID approved')),
        el('p', { className: 'greeting' }, name), el('div', { className: 'muted' }, [c.email, c.joined && `joined ${new Date(c.joined).toLocaleDateString(undefined, { dateStyle: 'medium' })}`].filter(Boolean).join(', '))),
      el('dl', {}, [['Sent in total', round(c.cents)], ['Transfers', c.transfers], ['Disputes', c.history.disputes.length]].map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, String(v)))))),
    c.blocked && el('div', { className: 'card notice' }, el('b', {}, 'They cannot send. '), c.blocked_reason ? `Why: ${c.blocked_reason}. ` : '', c.blocked_by === 'dispute' ? 'Stopped because they disputed a payment' : `Stopped by ${c.blocked_by}`, `, ${when(c.blocked_at)}.`),
    el('div', { className: 'acts' }, limitsButton, idButton, c.email && el('a', { className: 'btn', href: `mailto:${encodeURIComponent(c.email)}` }, lineIcon('mail'), 'Email'), stopButton),
    el('div', { className: 'split' },
      el('div', { className: 'card' }, title('Money sent', 'Each month, last 12 months'), bars(c.months.map((m) => ({ value: m.cents / 100, label: month(m.month, { month: 'short' }), tip: `${month(m.month, { month: 'long', year: 'numeric' })}: ${usd(m.cents)}` })), { height: 262, format: (v) => `$${Math.round(v).toLocaleString('en-US')}`, about: 'Dollars sent each month' })),
      el('div', { className: 'card' }, title('Limits', own ? 'Only for this person' : 'Same as everyone'), limit('Last 24 hours', l.dayCents, l.dailyCents), limit('Last 30 days', l.monthCents, l.monthlyCents), el('div', { className: 'limit last between' }, el('span', {}, 'Most in one send'), el('b', {}, whole(l.maxCents / 100))))),
    el('div', { className: 'split' }, history,
      el('div', { className: 'card' }, title('Sends to', 'Last 12 months'), c.recipients.length ? el('div', { className: 'lines' }, c.recipients.map((r) => el('div', {}, face(r.name || r.number), el('span', { className: 'grow' }, el('b', {}, r.name || r.number), el('span', { className: 'muted' }, `${place(r)}, ${r.number}`)), el('b', { className: 'amount' }, round(r.cents)))))
        : el('div', { className: 'none' }, 'Nobody yet'))),
  ];
}
