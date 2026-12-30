// Everything from the server is added as text, never as HTML, because customers choose their own names.
import { bars, spark } from './charts.js';

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

async function api(path, method = 'GET', body) {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  if (res.status === 401 || res.status === 403) showSignIn(data.error);
  throw new Error(data.error || 'Something went wrong.');
}

let toastTimer;
function toast(text, bad) {
  const t = $('toast');
  t.textContent = text;
  t.className = bad ? 'bad' : '';
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
}

// Asks before anything that moves money or changes an account. Gives back the typed text, true, or null.
// With fields ([key, label, value, hint, picks]) it gives back what was typed in each.
function ask(title, message, { yes, danger, input, fields = [] } = {}) {
  const dialog = $('dialog');
  return new Promise((done) => {
    const field = input ? el('input', { id: 'answer', required: true, maxLength: 200 }) : null;
    const typed = fields.map(([key, label, value, hint, picks]) => {
      const box = el('input', { id: `f-${key}`, type: 'number', step: 'any', min: 0, inputMode: 'decimal', value: value ?? '', placeholder: hint });
      return [key, label, box, picks && el('div', { className: 'chips' }, picks.map((n) => el('button', { type: 'button', className: 'chip', onclick: () => { box.value = n; } }, `$${n}`)))];
    });
    const form = el('form', { method: 'dialog', className: 'form' },
      el('h2', {}, title), el('div', { className: 'muted' }, message),
      typed.map(([key, label, box, picks]) => el('div', {}, el('label', { htmlFor: `f-${key}` }, label), box, picks || '')),
      field && el('div', {}, el('label', { htmlFor: 'answer' }, input), field),
      el('div', { className: 'actions' },
        el('button', { className: `btn primary${danger ? ' red' : ''}`, value: 'yes' }, yes || 'Confirm'),
        el('button', { className: 'btn', value: 'no', formNoValidate: true }, 'Cancel')));
    dialog.replaceChildren(form);
    dialog.returnValue = '';
    dialog.addEventListener('close', () => done(dialog.returnValue === 'yes' ? (field ? field.value.trim() : typed.length ? Object.fromEntries(typed.map(([key, , box]) => [key, box.value])) : true) : null), { once: true });
    dialog.showModal();
  });
}

const usd = (cents) => `$${(Number(cents) / 100).toFixed(2)}`;
const gmd = (n) => `D ${Number(n).toLocaleString('en-US')}`;
const when = (s) => new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const ref = (id) => `2R-${id.slice(0, 8).toUpperCase()}`;
const WALLETS = { wave: 'Wave', afrimoney: 'Afrimoney', qmoney: 'QMoney', yonna: 'Yonna', aps: 'APS Wallet', bank: 'Bank' };
const STATUS = {
  CREATED: ['Not paid', ''], EXPIRED: ['Expired', ''], PAID: ['Paid, waiting', 'amber'], PAYOUT_PENDING: ['Sending', 'amber'],
  DELIVERED: ['Completed', 'green'], PAYOUT_FAILED: ['Refunding', 'red'], REFUNDED: ['Refunded', 'red'],
  pending: ['To review', 'amber'], approved: ['Verified', 'green'], rejected: ['Rejected', 'red'],
  needs_response: ['Reply needed', 'red'], warning_needs_response: ['Reply needed', 'red'], under_review: ['Bank is deciding', 'amber'], warning_under_review: ['Bank is deciding', 'amber'],
  won: ['Won', 'green'], lost: ['Lost', 'red'], warning_closed: ['Closed', 'green'],
  succeeded: ['Completed', 'green'], failed: ['Failed', 'red'], reversed: ['Reversed', 'red'], unknown: ['Not confirmed', 'amber'], sending: ['Sending', 'amber'],
};
const badge = (status) => { const [label, tone] = STATUS[status] || [status, 'amber']; return el('span', { className: `badge ${tone}` }, label); };
const empty = (text) => el('div', { className: 'card empty' }, text);
const act = (label, run, extra = '') => {
  const button = el('button', { className: `btn ${extra}`, type: 'button' }, label);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await run(); } catch (e) { toast(e.message, true); }
    button.disabled = false;
  });
  return button;
};

// a is the deep shade, b the main one, c the pale one. The "go" part moves when its section is picked.
const [A, B, C] = ['a', 'b', 'c'].map((s) => `var(--${s})`);
const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const disc = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const go = (body) => `<g class="go">${body}</g>`;
const ICONS = {
  overview: rect(3.5, 3.5, 11.5, 15, 3.5, B) + rect(17, 3.5, 11.5, 9, 3.5, C) + go(rect(17, 14.5, 11.5, 14, 3.5, A)) + rect(3.5, 20.5, 11.5, 8, 3.5, C),
  transfers: go(shape('M5 8h14V4.6c0-1 1.1-1.5 1.9-.9l7.4 6.1c.6.5.6 1.4 0 1.9l-7.4 6.1c-.8.6-1.9.1-1.9-.9V13.5H5a2.75 2.75 0 0 1 0-5.5Z', B))
    + shape('M27 20.5H14v-3.2c0-1-1.100-1.500-1.900-.9l-7.400 5.8c-.6.5-.6 1.4 0 1.9l7.4 5.8c.8.6 1.900.1 1.900-.9V25.800h13a2.650 2.650 0 0 0 0-5.300Z', A),
  ids: rect(2.5, 6, 27, 20, 4.5, C) + shape('M7 6h18a4.5 4.5 0 0 1 4.5 4.5V12h-27v-1.500A4.500 4.500 0 0 1 7 6Z', B) + disc(10, 17, 3.3, A) + shape('M4.800 24c.5-2.600 2.600-3.800 5.200-3.800s4.700 1.200 5.200 3.800Z', A)
    + rect(18, 15.5, 8.5, 2.4, 1.2, B) + go(disc(22.500, 23, 6, A) + '<path d="m19.800 23 1.900 1.900 3.500-3.600" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>'),
  send: go(shape('M28.600 3.500 3.900 12.600c-1.300.5-1.300 2.300 0 2.800l9.100 3.600Z', B) + shape('M28.600 3.500 17 28c-.6 1.200-2.300 1.100-2.700-.2L13 19Z', A) + shape('m13 19 15.600-15.500L17 22.500l-3.400 4.500Z', C)),
  payments: rect(2.5, 6, 27, 20, 4.5, B) + rect(2.5, 10, 27, 4.4, 0, A) + rect(6.5, 18, 8, 3, 1.5, C) + go(disc(21, 20, 3.4, C) + disc(24.6, 20, 3.4, A)),
  rates: disc(16, 16, 13.500, B) + disc(16, 16, 10, C) + go('<path d="M19.800 11.800c-.8-1.100-2.100-1.700-3.700-1.700-2.100 0-3.600 1.100-3.600 2.800 0 3.900 7.500 2.200 7.500 6.200 0 1.800-1.600 3-3.900 3-1.800 0-3.300-.7-4.100-1.900M16 7.800v16.400" fill="none" stroke="var(--a)" stroke-width="2.400" stroke-linecap="round"/>'),
  customers: disc(22.500, 10.500, 4.200, C) + shape('M22.500 16.500c4.800 0 8 3.200 8 8 0 .9-.7 1.500-1.500 1.500H17v-8c1.500-1 3.400-1.500 5.500-1.500Z', C)
    + go(shape('M12 17.500c-6 0-10 3.800-10 9.500 0 1.100.900 2 2 2h16c1.100 0 2-.9 2-2 0-5.700-4-9.500-10-9.500Z', A) + disc(12, 11.500, 6, B)),
  activity: rect(3, 4, 26, 24, 5, C) + shape('M8 4h16a5 5 0 0 1 5 5v1H3V9a5 5 0 0 1 5-5Z', B)
    + go('<path d="M6.500 20h4.200l2.600-5.500 4.400 10 2.800-6.500 1.500 2h3.500" fill="none" stroke="var(--a)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'),
};
const icon = (name) => {
  const span = el('span', { className: `ico ${name}` });
  span.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[name]}</svg>`;
  return span;
};

const state = { view: 'overview', after: [], q: '', status: '', kyc: 'pending', only: '', id: '', part: '', graph: 'cents', summary: {} };
let myName = '';

// state.after holds the last row of each page already passed.
const pager = (rows, id = 'id') => (state.after.length > 0 || rows.length === 50) && el('div', { className: 'pager' },
  el('button', { className: 'btn', disabled: !state.after.length, onclick: () => { state.after = state.after.slice(0, -1); render(); } }, 'Previous'),
  el('button', { className: 'btn', disabled: rows.length < 50, onclick: () => { state.after = [...state.after, rows.at(-1)[id]]; render(); } }, 'Next'));
const pageStart = () => state.after.at(-1) ?? '';

// choices: [value, label, count]
const chips = (label, choices, now, pick) => el('div', { className: 'chips', role: 'group', 'aria-label': label }, choices.map(([value, text, count]) =>
  el('button', { type: 'button', className: 'chip', 'aria-pressed': String(value === now), onclick: () => pick(value) }, text, count === undefined ? null : el('em', {}, String(count)))));
const filterBy = (key) => (value) => { state[key] = value; state.after = []; render(); };
const whole = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;
const round = (cents) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const face = (name, big) => el('span', { className: `face${big ? ' big' : ''}`, 'aria-hidden': 'true' }, (name || '?').split(/[\s@]+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase());
const title = (text, note) => el('div', {}, el('h2', {}, text), note && el('div', { className: 'muted' }, note));
const total = (rows, key) => rows.reduce((sum, r) => sum + r[key], 0);
const minutesBehind = () => new Date().getTimezoneOffset();
const dayName = (d, options) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', ...options });
const place = (t) => t.bank_name || WALLETS[t.channel] || t.channel;

// The same words and marks as in the customer's app.
const OUTCOME = { DELIVERED: ['Completed', 'ok'], PAID: ['Pending', 'wait'], PAYOUT_PENDING: ['Pending', 'wait'], PAYOUT_FAILED: ['Failed', 'bad'], REFUNDED: ['Refunded', 'back'], CREATED: ['Not paid', 'back'], EXPIRED: ['Not paid', 'back'] };
const MARKS = { ok: 'm4.5 8.200 2.400 2.400 4.600-5', wait: 'M8 4.500V8l2.300 1.500', bad: 'm5.500 5.500 5 5m0-5-5 5', back: 'M5 6.500h4.500a2.200 2.200 0 0 1 0 4.500H6M6.800 4.500 4.800 6.500l2 2' };
const outcome = (status) => {
  const [label, mark] = OUTCOME[status] || [status, 'wait'], sign = el('i', {});
  sign.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.500"/><path d="${MARKS[mark]}"/></svg>`;
  return el('span', { className: `outcome ${mark}` }, sign, el('span', {}, label));
};

async function overview() {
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
        el('p', { className: 'greeting' }, `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}${myName ? `, ${myName}` : ''}`),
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
const meter = (part, hot) => { const fill = el('i', { className: hot ? 'hot' : '' }); fill.style.width = `${Math.min(100, Math.max(0, part * 100))}%`; return el('span', { className: 'meter' }, fill); };

async function transfers() {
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

const DOCS = { drivers_license: "Driver's license", passport: 'Passport', state_id: 'State ID' };
// A picture that opens larger, by mouse or keyboard.
const photo = (src, alt, open) => el('img', { src, alt, tabIndex: 0, role: 'button', onclick: open, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } } });
const zoom = (src, alt) => { $('dialog').replaceChildren(el('img', { src, alt }), el('form', { method: 'dialog', className: 'actions' }, el('button', { className: 'btn' }, 'Close'))); $('dialog').showModal(); };

async function ids() {
  const rows = await api(`/admin/api/kyc?${new URLSearchParams({ status: state.kyc, after: pageStart() })}`);
  const filter = chips('Which IDs', [['pending', 'To review', state.summary.ids], ['approved', 'Verified'], ['rejected', 'Rejected']], state.kyc, filterBy('kyc'));

  const card = (k) => {
    const name = `${k.first_name || ''} ${k.last_name || ''}`.trim();
    const src = (which) => `/admin/api/kyc/${encodeURIComponent(k.user_id)}/${which}`;
    const decide = async (decision, body) => { await api(`/admin/api/kyc/${encodeURIComponent(k.user_id)}/${decision}`, 'POST', body); toast(decision === 'approve' ? `${name} is verified` : `${name} was asked to try again`); await render(); };
    const photos = el('div', { className: 'photos' });
    const open = el('button', { className: 'btn', type: 'button', onclick: () => {
      photos.replaceChildren(...[['id', 'ID document'], ['selfie', 'Selfie']].map(([which, alt]) => photo(src(which), alt, () => zoom(src(which), alt))));
      open.hidden = true;
    } }, 'Show photos');
    return el('div', { className: 'card' },
      el('div', { className: 'row' },
        el('div', {}, el('b', {}, name), ' ', badge(k.status),
          el('div', { className: 'muted' }, `Born ${k.birth_date} · ${DOCS[k.doc_type] || k.doc_type}`),
          el('div', { className: 'muted' }, `${k.email || ''} · sent ${when(k.submitted_at)}`),
          k.reviewed_by && el('div', { className: 'muted' }, `Checked by ${k.reviewed_by}${k.reason ? ` · ${k.reason}` : ''}`))),
      photos,
      el('div', { className: 'actions' }, open,
        k.status === 'pending' && act('Approve', async () => { if (await ask(`Approve ${name}?`, 'The name and birth date match the ID, and the selfie is the same person.', { yes: 'Approve' })) await decide('approve'); }, 'primary'),
        k.status !== 'rejected' && act(k.status === 'approved' ? 'Withdraw approval' : 'Reject', async () => {
          const reason = await ask(`Reject ${name}?`, 'They see this reason and can send new photos.', { yes: 'Reject', danger: true, input: 'Reason' });
          if (reason) await decide('reject', { reason });
        }, 'danger')));
  };
  return [filter, rows.length ? rows.map(card) : empty(state.kyc === 'pending' ? 'Nothing to review.' : 'None yet.'), pager(rows, 'user_id')];
}

let payoutId = crypto.randomUUID();
// Zelle cannot tell our server that money arrived, so the admin looks in their bank app and types it in.
const PAID_BY = { zelle: 'Zelle', cash: 'Cash', other: 'Other' };
async function send() {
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

const CARDS = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', unionpay: 'UnionPay', jcb: 'JCB', diners: 'Diners' };
const cardName = (c) => { if (!c) return 'Card'; const [brand, last4] = c.split(' '); return `${CARDS[brand] || 'Card'}${last4 ? ` ending ${last4}` : ''}`; };
const WALLET_PAY = { apple_pay: 'Apple Pay', google_pay: 'Google Pay' };
const REASONS = { fraudulent: 'They say they did not pay', product_not_received: 'They say it never arrived', duplicate: 'They say they were charged twice', unrecognized: 'They do not recognise it', credit_not_processed: 'They say a refund is missing', general: 'No reason given' };
const day = (s) => new Date(s).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const stripeLink = (path, test, label) => el('a', { className: 'btn', href: `https://dashboard.stripe.com/${test ? 'test/' : ''}${path}`, target: '_blank', rel: 'noopener noreferrer' }, label);

async function payments() {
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

async function rates() {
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

function standing(c, monthly) {
  const [label, tone] = c.blocked ? ['Stopped', 'red'] : c.kyc === 'pending' ? ['ID to review', 'amber'] : c.kyc === 'rejected' ? ['ID rejected', 'red'] : c.idNeeded && c.kyc !== 'approved' ? ['No ID yet', '']
    : c.month_cents / 100 >= monthly * 0.9 ? ['Close to limit', 'amber'] : c.max_usd || c.daily_usd || c.monthly_usd ? ['Own limits', 'blue'] : ['Can send', 'green'];
  return el('span', { className: `badge ${tone}` }, label);
}

async function customers() {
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

const LINE_ICONS = {
  limit: '<path d="M4 17a8.500 8.500 0 1 1 16 0M12 15l3.500-5"/>', stop: '<circle cx="12" cy="12" r="8.500"/><path d="m6.200 6.200 11.600 11.600"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="3"/><path d="m4.500 8 7.500 5.500L19.500 8"/>',
  id: '<rect x="3.500" y="5.500" width="17" height="13" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6.500 15.500c.6-1.300 4.400-1.300 5 0M14.500 10.500h3M14.500 13.500h3"/>', check: '<path d="m6 12.500 4 4 8-9"/>',
  plane: '<path d="M20 4 4 10.500l6 2.500 2.500 6.500L20 4ZM10 13l4-4"/>', join: '<circle cx="12" cy="9" r="3.500"/><path d="M5.500 19c1-4 12-4 13 0"/>',
};
const lineIcon = (name) => { const span = el('span', { className: 'line-icon' }); span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${LINE_ICONS[name]}</svg>`; return span; };
const withIcon = (button, name) => { button.prepend(lineIcon(name)); return button; };

async function customer() {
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

const DONE = {
  limits: ['Limits changed', 'limit'], block: ['Stopped from sending', 'stop'], unblock: ['Allowed to send again', 'check'],
  'id-approve': ['ID approved', 'check'], 'id-reject': ['ID rejected', 'stop'], 'view-id': ['ID photo opened'], rates: ['Rates or limits changed'],
  send: ['Transfer sent again'], 'sent-by-hand': ['Transfer marked as sent by hand'], refund: ['Transfer refunded'], payout: ['Money sent by hand'],
};
const ON_TRANSFER = ['send', 'sent-by-hand', 'refund'];
function noteOf({ action, detail }) {
  if (action === 'view-id') return detail === 'selfie' ? 'the selfie' : 'the document';
  if (action !== 'limits') return detail;
  let v;
  try { v = JSON.parse(detail); } catch { return detail; }
  return [v.maxUsd && `${whole(v.maxUsd)} a send`, v.dailyUsd && `${whole(v.dailyUsd)} in 24 hours`, v.monthlyUsd && `${whole(v.monthlyUsd)} in 30 days`].filter(Boolean).join(', ') || 'same as everyone';
}

async function activity() {
  const rows = await api(`/admin/api/audit?after=${pageStart()}`);
  return [rows.length ? rows.map((a) => el('div', { className: 'card' }, el('b', {}, DONE[a.action]?.[0] || a.action), el('div', { className: 'muted' }, [a.name || (ON_TRANSFER.includes(a.action) && ref(a.target)), noteOf(a)].filter(Boolean).join(' · ')), el('div', { className: 'muted' }, `${a.admin_email} · ${when(a.created_at)}`))) : empty('Nothing yet.'), pager(rows)];
}

const VIEWS = {
  overview: ['Dashboard', overview], transfers: ['Transfers', transfers], send: ['Send money', send], customers: ['Customers', customers], ids: ['ID checks', ids],
  payments: ['Payments', payments], rates: ['Rates and limits', rates], activity: ['Activity', activity], customer: ['Customer', customer],
};
const MENU = [['', ['overview', 'transfers', 'send']], ['People', ['customers', 'ids']], ['Money', ['payments', 'rates', 'activity']]];

let drawnNav = '';
function drawNav() {
  const s = state.summary, counts = { transfers: s.waiting, ids: s.ids, payments: s.disputes, customers: s.customers }, at = state.view === 'customer' ? 'customers' : state.view;
  const now = JSON.stringify([at, counts]);
  if (now === drawnNav) return;
  drawnNav = now;
  $('nav').replaceChildren(...MENU.flatMap(([group, keys]) => [group && el('div', { className: 'group' }, group), ...keys.map((key) =>
    el('button', { type: 'button', 'aria-current': at === key ? 'page' : 'false', onclick: () => show(key) }, icon(key), VIEWS[key][0], counts[key] ? el('span', { className: 'count' }, counts[key].toLocaleString('en-US')) : null))]).filter(Boolean));
}

// While the phone menu is open, the page behind it cannot be used.
function drawer(open) {
  $('app').classList.toggle('open', open);
  $('scrim').hidden = !open;
  $('content').inert = open;
  $('menu').setAttribute('aria-expanded', String(open));
}
$('menu').addEventListener('click', () => { drawer(true); $('nav').querySelector('[aria-current="page"]')?.focus(); });
$('scrim').addEventListener('click', () => drawer(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('app').classList.contains('open')) { drawer(false); $('menu').focus(); } });
addEventListener('resize', () => { if (innerWidth >= 900) drawer(false); });

let drawing = 0;
async function render() {
  const mine = ++drawing;
  try {
    state.summary = await api('/admin/api/summary');
    const [title, view] = VIEWS[state.view];
    const content = await view();
    if (mine !== drawing) return; // a newer click won
    $('title').textContent = title;
    $('back').hidden = state.view !== 'customer';
    $('q').value = state.q;
    $('view').replaceChildren(...[content].flat(3).filter(Boolean));
    drawNav();
  } catch (e) { toast(e.message, true); }
}
const address = () => (state.view === 'customer' ? `customer/${encodeURIComponent(state.id)}` : state.view);
function show(view, set = {}) {
  Object.assign(state, { view, after: [], q: '', status: '', only: '', part: '' }, set);
  if (location.hash.slice(1) !== address()) location.hash = address();
  drawer(false);
  scrollTo(0, 0);
  render();
}
// From the address, so a link, a reload and the back button all open the right page.
function fromAddress() {
  const [view, id] = location.hash.slice(1).split('/');
  if (!Object.hasOwn(VIEWS, view) || (view === 'customer' && !id)) return null;
  try { return [view, id ? { id: decodeURIComponent(id) } : {}]; } catch { return null; }
}
addEventListener('hashchange', () => { const to = fromAddress(); if (to && !$('app').hidden && location.hash.slice(1) !== address()) show(...to); });
$('back').addEventListener('click', () => show('customers'));
$('find').addEventListener('submit', (e) => { e.preventDefault(); show(['customers', 'customer'].includes(state.view) ? 'customers' : 'transfers', { q: $('q').value.trim() }); });

function showSignIn(note) {
  drawer(false);
  $('app').hidden = true;
  $('dialog').open && $('dialog').close();
  $('signin').hidden = false;
  if (note && note !== 'Please sign in.') $('signin-note').textContent = note;
}

$('google').addEventListener('click', async () => {
  try {
    await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const { url } = await api('/api/auth/sign-in/social', 'POST', { provider: 'google', callbackURL: `${location.origin}/admin/` });
    location.assign(url);
  } catch (e) { toast(e.message, true); }
});
$('signout').addEventListener('click', async () => { await api('/api/auth/sign-out', 'POST', {}).catch(() => {}); location.reload(); });
$('refresh').addEventListener('click', () => render());

try {
  const me = await api('/admin/api/me');
  $('who').textContent = me.email;
  myName = (me.name || '').trim().split(/\s+/)[0];
  $('app').hidden = false;
  const to = fromAddress();
  if (to) Object.assign(state, { view: to[0] }, to[1]);
  await render();
} catch (e) {
  if ($('signin').hidden) { showSignIn(); toast(e.message, true); }
}
