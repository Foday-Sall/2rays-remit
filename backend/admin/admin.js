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
// With fields ([key, label, value]) it resolves to what was typed in each; those may be left empty.
function ask(title, message, { yes, danger, input, fields = [] } = {}) {
  const dialog = $('dialog');
  return new Promise((done) => {
    const field = input ? el('input', { id: 'answer', required: true, maxLength: 200 }) : null;
    const typed = fields.map(([key, label, value]) => [key, label, el('input', { id: `f-${key}`, type: 'number', step: 'any', min: 0, inputMode: 'decimal', value: value ?? '', placeholder: 'Same as everyone' })]);
    const form = el('form', { method: 'dialog', className: 'form' },
      el('h2', {}, title), el('div', { className: 'muted' }, message),
      typed.map(([key, label, box]) => el('div', {}, el('label', { htmlFor: `f-${key}` }, label), box)),
      field && el('div', {}, el('label', { htmlFor: 'answer' }, input), field),
      el('div', { className: 'actions' },
        el('button', { className: `btn primary`, value: 'yes' }, yes || 'Confirm'),
        el('button', { className: 'btn', value: 'no', formNoValidate: true }, 'Cancel')));
    dialog.replaceChildren(form);
    dialog.returnValue = '';
    dialog.addEventListener('close', () => done(dialog.returnValue === 'yes' ? (field ? field.value.trim() : typed.length ? Object.fromEntries(typed.map(([key, , box]) => [key, box.value])) : true) : null), { once: true });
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

// Solid icons in three shades of one colour, as in Anditu: a is the deep shade, b the main one, c the
// pale one (set in admin.css). The "go" part moves when its section is picked. Every string is fixed.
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
    tile(s.disputes, 'Disputes to reply to', 'payments'),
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
// Zelle has no way to tell our server that money arrived, so the admin looks in their bank app and types it in.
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
  // The live rate, less our fee and Waychit's cost. No card was used, so no Stripe cost. The admin can still change it.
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

// Straight from Stripe, read by our server. Nothing here is typed in by hand.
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

  const filter = el('select', { 'aria-label': 'Which payments' }, [['', 'All payments'], ['succeeded', 'Paid'], ['failed', 'Failed'], ['refunded', 'Refunded'], ['disputed', 'Disputed']].map(([value, label]) => el('option', { value }, label)));
  filter.value = state.status;
  filter.addEventListener('change', () => { state.status = filter.value; render(); });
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
  ];
  const limits = [['minUsd', 'Smallest send $', p.minUsd], ['maxUsd', 'Largest send $', p.maxUsd], ['dailyUsd', 'Most in 24 hours $', p.dailyUsd], ['monthlyUsd', 'Most in 30 days $', p.monthlyUsd]];
  const block = el('input', { id: 'r-block', type: 'checkbox', checked: p.blockOnDispute });
  const inputs = Object.fromEntries([...fields, ...limits].map(([key, , value]) => [key, el('input', { id: `r-${key}`, type: 'number', step: 'any', required: true, value })]));
  const box = ([key, label]) => el('div', { className: key === 'rate' ? 'wide' : '' }, el('label', { htmlFor: `r-${key}` }, label), inputs[key]);
  const submit = el('button', { className: 'btn primary', type: 'submit' }, 'Save');
  const form = el('form', { className: 'card form two' },
    el('h2', { className: 'wide' }, 'Rate and fees'), fields.map(box),
    el('h2', { className: 'wide' }, 'Limits for every customer'), limits.map(box),
    el('div', { className: 'wide muted' }, 'To give one person a different limit, open Customers and press Limits.'),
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

async function customers() {
  const [rows, all] = await Promise.all([api(`/admin/api/customers?${new URLSearchParams({ q: state.q, page: state.page })}`), api('/admin/api/pricing')]);
  const whole = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  const card = (c) => el('div', { className: 'card' },
    el('div', { className: 'row' },
      el('div', {}, el('b', {}, c.name || c.email), ' ', c.kyc ? badge(c.kyc) : el('span', { className: 'badge' }, 'No ID'), c.blocked ? [' ', el('span', { className: 'badge red' }, 'Blocked')] : null,
        c.max_usd || c.daily_usd || c.monthly_usd ? [' ', el('span', { className: 'badge blue' }, 'Own limits')] : null,
        el('div', { className: 'muted' }, c.email),
        el('div', { className: 'muted' }, `Up to ${whole(c.max_usd ?? all.maxUsd)} a send · ${whole(c.day_cents / 100)} of ${whole(c.daily_usd ?? all.dailyUsd)} in 24 hours · ${whole(c.month_cents / 100)} of ${whole(c.monthly_usd ?? all.monthlyUsd)} in 30 days`)),
      el('div', { className: 'amount' }, usd(c.paid_cents), el('div', { className: 'muted' }, `${c.transfers} ${Number(c.transfers) === 1 ? 'transfer' : 'transfers'}`))),
    el('div', { className: 'actions' }, act('Limits', async () => {
      const own = await ask(`Limits for ${c.name || c.email}`, `Only for this person, higher or lower. Leave one empty to use the same as everyone: ${whole(all.maxUsd)} a send, ${whole(all.dailyUsd)} in 24 hours, ${whole(all.monthlyUsd)} in 30 days.`,
        { yes: 'Save', fields: [['maxUsd', 'Most in one send $', c.max_usd && +c.max_usd], ['dailyUsd', 'Most in 24 hours $', c.daily_usd && +c.daily_usd], ['monthlyUsd', 'Most in 30 days $', c.monthly_usd && +c.monthly_usd]] });
      if (!own) return;
      await api(`/admin/api/customers/${encodeURIComponent(c.id)}/limits`, 'PUT', own);
      toast('Limits saved');
      await render();
    }), act(c.blocked ? 'Unblock' : 'Block sending', async () => {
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
  overview: ['Overview', overview], transfers: ['Transfers', transfers], payments: ['Payments', payments], ids: ['ID checks', ids], send: ['Send money', send],
  rates: ['Rates and limits', rates], customers: ['Customers', customers], activity: ['Activity', activity],
};

let drawnNav = '';
function drawNav() {
  const now = `${state.view}:${state.summary.ids}:${state.summary.waiting}:${state.summary.disputes}`;
  if (now === drawnNav) return;
  drawnNav = now;
  $('nav').replaceChildren(...Object.entries(VIEWS).flatMap(([key, [label]]) => {
    const count = key === 'ids' ? state.summary.ids : key === 'transfers' ? state.summary.waiting : key === 'payments' ? state.summary.disputes : 0;
    const pill = count ? el('span', { className: key === 'ids' ? 'count blue' : 'count' }, String(count), el('span', { className: 'word' }, { ids: ' new', transfers: ' waiting', payments: ' disputed' }[key])) : null;
    const item = el('button', { type: 'button', 'aria-current': state.view === key ? 'page' : 'false', onclick: () => show(key) }, icon(key), label, pill);
    return key === 'send' ? [el('div', { className: 'group' }, 'Manage'), item] : [item];
  }));
}

// The drawer on phones. While it is open the page behind it cannot be tapped or tabbed to.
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
    $('view').replaceChildren(...[content].flat(2).filter(Boolean));
    drawNav();
  } catch (e) { toast(e.message, true); }
}
function show(view, set = {}) {
  Object.assign(state, { view, page: 1, q: '', status: '' }, set);
  location.hash = view;
  drawer(false);
  render();
}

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
  $('app').hidden = false;
  if (VIEWS[location.hash.slice(1)]) state.view = location.hash.slice(1);
  await render();
} catch (e) {
  if ($('signin').hidden) { showSignIn(); toast(e.message, true); }
}
