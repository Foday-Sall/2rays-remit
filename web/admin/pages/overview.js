import { bars, spark } from '../charts.js';
import { api } from '../lib/api.js';
import { show, state } from '../lib/app.js';
import { el } from '../lib/dom.js';
import { dayName, minutesBehind, place, round, total, usd, whole } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { chips } from '../lib/list.js';
import { face, meter, outcome, title } from '../lib/marks.js';
import { WALLETS } from '../lib/words.js';

export async function overview() {
  const s = state.summary, { days, wallets, latest } = await api(`/admin/api/overview?offset=${minutesBehind()}`);
  const today = days[29], fortnight = days.slice(-14), sent = total(days, 'transfers');
  const waiting = [[s.waiting, 'transfer', 'to send', 'transfers', { status: 'PAID' }], [s.ids, 'ID', 'to review', 'ids', { kyc: 'pending' }], [s.disputes, 'dispute', 'to answer', 'payments']].filter(([n]) => n);
  const hour = new Date().getHours();
  const week = (key) => {
    const now = total(days.slice(-7), key), before = total(days.slice(-14, -7), key), change = before ? Math.round((now / before - 1) * 100) : null;
    return [now, el('div', { className: 'muted' }, change === null ? 'last 7 days' : [el('span', { className: `delta${change < 0 ? ' down' : ''}` }, `${change < 0 ? '' : '+'}${change}%`), ' vs 7 days before'])];
  };
  const kpi = (dark, label, name, value, note, line) => el('div', { className: `card kpi${dark ? ' ink' : ''}` },
    el('div', { className: 'between' }, el('span', { className: 'muted' }, label), el('span', { className: 'dot' }, icon(name))), el('b', { className: 'number' }, value), note, spark(line));
  const [money, moneyNote] = week('cents'), [count, countNote] = week('transfers'), [people, peopleNote] = week('customers');
  const graph = (key, height) => bars(fortnight.map((d) => ({
    value: key === 'cents' ? d.cents / 100 : d[key], label: d === today ? 'Today' : dayName(d.day, { month: 'short', day: 'numeric' }),
    tip: `${dayName(d.day, { weekday: 'short', month: 'short', day: 'numeric' })}: ${key === 'cents' ? usd(d.cents) : `${d[key]} ${key === 'transfers' ? 'transfers' : 'new customers'}`}`,
  })), { height, format: (v) => (key === 'cents' ? `$${Math.round(v).toLocaleString('en-US')}` : String(v)), about: `${key === 'cents' ? 'Dollars sent' : key === 'transfers' ? 'Transfers' : 'New customers'} each day, last 14 days` });
  const NOTES = { cents: 'Dollars sent, last 14 days', transfers: 'Transfers, last 14 days', customers: 'Sign-ups, last 14 days' };
  const main = el('div', { className: 'card' });
  const drawMain = () => main.replaceChildren(el('div', { className: 'between wrap' }, title('Day by day', NOTES[state.graph]),
    chips('Graph', [['cents', 'Money'], ['transfers', 'Transfers'], ['customers', 'Customers']], state.graph, (key) => { state.graph = key; drawMain(); })), graph(state.graph, 262));
  drawMain();
  const most = Math.max(...wallets.map((w) => w.cents), 1);
  return [
    el('div', { className: 'duo' },
      el('div', { className: 'card hello' }, el('div', { className: 'muted' }, new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })),
        el('p', { className: 'greeting' }, `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}${state.myName ? `, ${state.myName}` : ''}`),
        el('div', { className: 'muted' }, `${today.transfers === 1 ? '1 transfer' : `${today.transfers} transfers`} today. ${waiting.length ? 'Something is waiting for you.' : 'Nothing is waiting for you.'}`)),
      el('div', { className: 'card lime todo' }, waiting.length
        ? waiting.map(([n, what, todo, view, set]) => el('button', { type: 'button', onclick: () => show(view, set) }, icon(view), el('b', {}, `${n} ${what}${n === 1 ? '' : 's'} ${todo}`), el('i', { className: 'chev' })))
        : el('div', { className: 'clear' }, el('b', {}, 'All done'), el('div', { className: 'muted' }, 'New transfers, IDs and disputes show up here.')))),
    el('div', { className: 'four' },
      kpi(true, 'Money sent, 7 days', 'send', round(money), moneyNote, days.map((d) => d.cents)), kpi(false, 'Transfers, 7 days', 'transfers', count, countNote, days.map((d) => d.transfers)),
      kpi(false, 'New customers, 7 days', 'customers', people, peopleNote, days.map((d) => d.customers)),
      kpi(false, 'Average send', 'payments', sent ? round(total(days, 'cents') / sent) : '$0', el('div', { className: 'muted' }, 'last 30 days'), days.map((d) => (d.transfers ? d.cents / d.transfers : 0)))),
    el('div', { className: 'split' }, main,
      el('div', { className: 'card' }, title('Where the money goes', 'Last 30 days'), wallets.length
        ? el('div', { className: 'meters' }, wallets.map((w) => el('div', {}, el('span', {}, WALLETS[w.channel] || w.channel), meter(w.cents / most), el('b', {}, round(w.cents)))))
        : el('div', { className: 'none' }, 'Nothing here yet'))),
    el('div', { className: 'split even' },
      el('div', { className: 'card' }, title('New customers', NOTES.customers), graph('customers', 230)),
      el('div', { className: 'card' }, title('Latest transfers'), latest.length ? el('div', { className: 'lines' }, latest.map((t) => el('button', { type: 'button', onclick: () => show('customer', { id: t.user_id }) },
        face(t.recipient), el('span', { className: 'grow' }, el('b', {}, t.recipient), el('span', { className: 'muted' }, `${place(t)}, from ${t.sender || 'unknown'}`)), outcome(t.status), el('b', { className: 'amount' }, whole(t.send_cents / 100)))))
        : el('div', { className: 'none' }, 'Nothing here yet'))),
  ];
}
