// The admin dashboard. Everything from the server is put on the page as text, never as HTML,
// because customers choose their own names.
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

// Asks before anything that moves money or changes an account. Resolves to the typed text, true, or null.
function ask(title, message, { yes, danger, input } = {}) {
  const dialog = $('dialog');
  return new Promise((done) => {
    const field = input ? el('input', { id: 'answer', required: true, maxLength: 200 }) : null;
    const form = el('form', { method: 'dialog', className: 'form' },
      el('h2', {}, title), el('div', { className: 'muted' }, message),
      field && el('div', {}, el('label', { htmlFor: 'answer' }, input), field),
      el('div', { className: 'actions' },
        el('button', { className: `btn primary`, value: 'yes' }, yes || 'Confirm'),
        el('button', { className: 'btn', value: 'no', formNoValidate: true }, 'Cancel')));
    dialog.replaceChildren(form);
    dialog.returnValue = '';
    dialog.addEventListener('close', () => done(dialog.returnValue === 'yes' ? (field ? field.value.trim() : true) : null), { once: true });
    dialog.showModal();
    if (danger) form.querySelector('.primary').style.background = 'var(--red)';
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

const ICONS = {
  overview: 'M4 13h7V4H4zm9 7h7v-9h-7zm0-16v5h7V4zM4 20h7v-5H4z',
  transfers: 'M4 8h13l-3-3m6 11H7l3 3',
  ids: 'M3 6h18v12H3zM7 10h4v5H7zm7 0h4m-4 4h4',
  send: 'M21 3L10 14m11-11l-7 18-4-7-7-4z',
  rates: 'M12 3v18m5-14c-1-1.5-3-2-5-2-3 0-4.5 1.5-4.5 3.5S9 11 12 12s4.500 1.500 4.500 3.500S15 19 12 19c-2.500 0-4.500-1-5-2.500',
  customers: 'M9 11a4 4 0 100-8 4 4 0 000 8zm-7 9c0-3.500 3-6 7-6s7 2.500 7 6m1-16a4 4 0 010 7m2 3c2 1 3 3 3 6',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
};
const icon = (name) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  Object.entries({ d: ICONS[name], fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }).forEach(([k, v]) => path.setAttribute(k, v));
  svg.append(path);
  return svg;
};

// ---- sections ----
const state = { view: 'overview', page: 1, q: '', status: '', kyc: 'pending', summary: {} };

const search = (placeholder) => {
  const input = el('input', { type: 'search', placeholder, value: state.q, 'aria-label': placeholder });
  input.addEventListener('change', () => { state.q = input.value; state.page = 1; render(); });
  return input;
};
const pager = (count) => (state.page > 1 || count === 50) && el('div', { className: 'pager' },
  el('button', { className: 'btn', disabled: state.page === 1, onclick: () => { state.page -= 1; render(); } }, 'Previous'),
  el('button', { className: 'btn', disabled: count < 50, onclick: () => { state.page += 1; render(); } }, 'Next'));

async function overview() {
  const s = state.summary;
  const tile = (value, label, go, set = {}) => el('button', { className: 'card tile', onclick: () => show(go, set) }, el('b', {}, value), el('span', {}, label));
  return el('div', { className: 'tiles' },
    tile(s.waiting, 'Paid and waiting to be sent', 'transfers', { status: 'PAID' }),
    tile(s.ids, 'IDs to review', 'ids', { kyc: 'pending' }),
    tile(s.sending, 'Being sent now', 'transfers', { status: 'PAYOUT_PENDING' }),
    tile(s.delivered, 'Completed, last 30 days', 'transfers', { status: 'DELIVERED' }),
    tile(usd(s.paid_cents), 'Customers paid, last 30 days', 'transfers'),
    tile(gmd(s.delivered_gmd), 'Delivered, last 30 days', 'transfers', { status: 'DELIVERED' }));
}

async function transfers() {
  const rows = await api(`/admin/api/transfers?${new URLSearchParams({ status: state.status, q: state.q, page: state.page })}`);
  const filter = el('select', { 'aria-label': 'Status' }, [['', 'All paid'], ['PAID', 'Paid, waiting'], ['PAYOUT_PENDING', 'Sending'], ['DELIVERED', 'Completed'], ['PAYOUT_FAILED', 'Refunding'], ['REFUNDED', 'Refunded']]
    .map(([value, label]) => el('option', { value }, label)));
  filter.value = state.status;
  filter.addEventListener('change', () => { state.status = filter.value; state.page = 1; render(); });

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
  return [el('div', { className: 'filters' }, search('Name, phone, email or reference'), filter), rows.length ? rows.map(card) : empty('No transfers here.'), pager(rows.length)];
}

const DOCS = { drivers_license: "Driver's license", passport: 'Passport', state_id: 'State ID' };
const zoom = (src, alt) => { $('dialog').replaceChildren(el('img', { src, alt }), el('form', { method: 'dialog', className: 'actions' }, el('button', { className: 'btn' }, 'Close'))); $('dialog').showModal(); };

async function ids() {
  const rows = await api(`/admin/api/kyc?status=${state.kyc}&page=${state.page}`);
  const filter = el('select', { 'aria-label': 'Which IDs' }, [['pending', 'To review'], ['approved', 'Verified'], ['rejected', 'Rejected']].map(([value, label]) => el('option', { value }, label)));
  filter.value = state.kyc;
  filter.addEventListener('change', () => { state.kyc = filter.value; state.page = 1; render(); });

  const card = (k) => {
    const name = `${k.first_name || ''} ${k.last_name || ''}`.trim();
    const src = (which) => `/admin/api/kyc/${encodeURIComponent(k.user_id)}/${which}`;
    const decide = async (decision, body) => { await api(`/admin/api/kyc/${encodeURIComponent(k.user_id)}/${decision}`, 'POST', body); toast(decision === 'approve' ? `${name} is verified` : `${name} was asked to try again`); await render(); };
    const photos = el('div', { className: 'photos' });
    // The photos are only fetched when opened, and each look is written to the activity list.
    const open = el('button', { className: 'btn', type: 'button', onclick: () => {
      photos.replaceChildren(...[['id', 'ID document'], ['selfie', 'Selfie']].map(([which, alt]) => el('img', { src: src(which), alt, onclick: () => zoom(src(which), alt) })));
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
  return [el('div', { className: 'filters' }, filter), rows.length ? rows.map(card) : empty(state.kyc === 'pending' ? 'Nothing to review.' : 'None yet.'), pager(rows.length)];
}

let payoutId = crypto.randomUUID();
async function send() {
  const rows = await api('/admin/api/payouts');
  const field = (label, input, wide) => el('div', { className: wide ? 'wide' : '' }, el('label', { htmlFor: input.id }, label), input);
  const channel = el('select', { id: 'p-channel' }, ['wave', 'afrimoney', 'qmoney', 'yonna', 'aps'].map((c) => el('option', { value: c }, WALLETS[c])));
  const phone = el('input', { id: 'p-phone', inputMode: 'numeric', required: true, placeholder: '83 or 87 and 7 more digits', maxLength: 13 });
  const amount = el('input', { id: 'p-amount', type: 'number', min: 1, step: 1, required: true, inputMode: 'numeric' });
  const name = el('input', { id: 'p-name', maxLength: 100 });
  const note = el('input', { id: 'p-note', maxLength: 200 });
  const submit = el('button', { className: 'btn primary', type: 'submit' }, 'Review and send');
  const form = el('form', { className: 'card form two' },
    el('h2', { className: 'wide' }, 'Send money from the Waychit balance'),
    field('Wallet', channel), field('Phone number', phone), field('Amount in dalasi', amount), field('Name (optional)', name),
    field('Note for your records (optional)', note, true), el('div', { className: 'wide' }, submit));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const number = `+220${phone.value.replace(/\D/g, '').replace(/^220/, '')}`;
    if (!(await ask(`Send ${gmd(amount.value)}?`, `${WALLETS[channel.value]} · ${number}${name.value ? ` · ${name.value}` : ''}. This moves real money.`, { yes: `Send ${gmd(amount.value)}` }))) return;
    submit.disabled = true;
    try {
      const p = await api('/admin/api/payouts', 'POST', { id: payoutId, channel: channel.value, phoneNumber: number, amountGmd: amount.value, recipientName: name.value, note: note.value });
      toast(p.status === 'failed' ? p.error : `Payout: ${(STATUS[p.status] || [p.status])[0]}`, p.status === 'failed');
      // "Not confirmed" keeps the same id, so trying again cannot pay twice.
      if (p.status !== 'unknown') { payoutId = crypto.randomUUID(); await render(); }
    } catch (err) { toast(err.message, true); }
    submit.disabled = false;
  });
  const past = (p) => el('div', { className: 'card' }, el('div', { className: 'row' },
    el('div', {}, el('b', {}, p.recipient_name || p.phone_number), ' ', badge(p.status),
      el('div', { className: 'muted' }, `${WALLETS[p.channel]} · ${p.phone_number} · ${when(p.created_at)}`),
      el('div', { className: 'muted' }, [p.created_by, p.note, p.error].filter(Boolean).join(' · '))),
    el('div', { className: 'amount' }, gmd(p.amount_gmd))));
  return [form, rows.map(past)];
}

async function rates() {
  const p = await api('/admin/api/pricing');
  const percent = (f) => +(f * 100).toFixed(3);
  const fields = [
    ['rate', 'Exchange rate (dalasi for $1)', p.rate], ['feePercent', 'Our fee %', percent(p.profitPct)],
    ['stripePercent', 'Stripe cost %', percent(p.stripePct)], ['stripeFlat', 'Stripe fixed cost $', p.stripeFlatUsd],
    ['payoutPercent', 'Waychit cost %', percent(p.payoutPct)], ['minUsd', 'Smallest send $', p.minUsd], ['maxUsd', 'Largest send $', p.maxUsd],
  ];
  const inputs = Object.fromEntries(fields.map(([key, , value]) => [key, el('input', { id: `r-${key}`, type: 'number', step: 'any', required: true, value })]));
  const submit = el('button', { className: 'btn primary', type: 'submit' }, 'Save rates');
  const form = el('form', { className: 'card form two' },
    fields.map(([key, label]) => el('div', { className: key === 'rate' ? 'wide' : '' }, el('label', { htmlFor: `r-${key}` }, label), inputs[key])),
    el('div', { className: 'wide' }, submit), el('div', { className: 'wide muted' }, `Last changed ${when(p.updatedAt)}`));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!(await ask('Change the live rates?', `Customers see them at once. $1 = D ${inputs.rate.value}, our fee ${inputs.feePercent.value}%.`, { yes: 'Save' }))) return;
    submit.disabled = true;
    try { await api('/admin/api/pricing', 'PUT', Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value]))); toast('Rates saved'); await render(); }
    catch (err) { toast(err.message, true); submit.disabled = false; }
  });
  return form;
}

async function customers() {
  const rows = await api(`/admin/api/customers?${new URLSearchParams({ q: state.q, page: state.page })}`);
  const card = (c) => el('div', { className: 'card' },
    el('div', { className: 'row' },
      el('div', {}, el('b', {}, c.name || c.email), ' ', c.kyc ? badge(c.kyc) : el('span', { className: 'badge' }, 'No ID'), c.blocked ? [' ', el('span', { className: 'badge red' }, 'Blocked')] : null,
        el('div', { className: 'muted' }, c.email)),
      el('div', { className: 'amount' }, usd(c.paid_cents), el('div', { className: 'muted' }, `${c.transfers} ${Number(c.transfers) === 1 ? 'transfer' : 'transfers'}`))),
    el('div', { className: 'actions' }, act(c.blocked ? 'Unblock' : 'Block sending', async () => {
      const action = c.blocked ? 'unblock' : 'block';
      if (!(await ask(`${c.blocked ? 'Unblock' : 'Block'} ${c.name || c.email}?`, c.blocked ? 'They can send again.' : 'They can still sign in and see their history, but cannot send.', { danger: !c.blocked }))) return;
      await api(`/admin/api/customers/${encodeURIComponent(c.id)}/${action}`, 'POST');
      await render();
    }, c.blocked ? '' : 'danger')));
  return [el('div', { className: 'filters' }, search('Name or email')), rows.length ? rows.map(card) : empty('No customers found.'), pager(rows.length)];
}

async function activity() {
  const rows = await api(`/admin/api/audit?page=${state.page}`);
  return [rows.length ? rows.map((a) => el('div', { className: 'card' }, el('b', {}, a.action), el('div', { className: 'muted' }, [a.target, a.detail].filter(Boolean).join(' · ')), el('div', { className: 'muted' }, `${a.admin_email} · ${when(a.created_at)}`))) : empty('Nothing yet.'), pager(rows.length)];
}

const VIEWS = {
  overview: ['Overview', overview], transfers: ['Transfers', transfers], ids: ['ID checks', ids], send: ['Send money', send],
  rates: ['Rates', rates], customers: ['Customers', customers], activity: ['Activity', activity],
};

function drawNav() {
  $('nav').replaceChildren(...Object.entries(VIEWS).map(([key, [label]]) => {
    const count = key === 'ids' ? state.summary.ids : key === 'transfers' ? state.summary.waiting : 0;
    return el('button', { type: 'button', 'aria-current': state.view === key ? 'page' : 'false', onclick: () => show(key) }, icon(key), label, count ? el('span', { className: 'count' }, String(count)) : null);
  }));
}

let drawing = 0;
async function render() {
  const mine = ++drawing;
  try {
    state.summary = await api('/admin/api/summary');
    const [title, view] = VIEWS[state.view];
    const content = await view();
    if (mine !== drawing) return; // a newer click won
    $('title').textContent = title;
    $('view').replaceChildren(...[content].flat(2).filter(Boolean));
    drawNav();
  } catch (e) { toast(e.message, true); }
}
function show(view, set = {}) {
  Object.assign(state, { view, page: 1, q: '', status: '' }, set);
  location.hash = view;
  render();
}

function showSignIn(note) {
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
  $('app').hidden = false;
  if (VIEWS[location.hash.slice(1)]) state.view = location.hash.slice(1);
  await render();
} catch (e) {
  if ($('signin').hidden) { showSignIn(); toast(e.message, true); }
}
