import { api } from './lib/api.js';
import { state } from './lib/app.js';
import { $, empty, toast } from './lib/dom.js';
import { open } from './lib/screen.js';
import { drawer, drawNav } from './menu.js';
import { activity } from './pages/activity.js';
import { customer } from './pages/customer.js';
import { customers } from './pages/customers.js';
import { ids } from './pages/ids.js';
import { overview } from './pages/overview.js';
import { payments } from './pages/payments.js';
import { rates } from './pages/rates.js';
import { send } from './pages/send.js';
import { transfers } from './pages/transfers.js';

const VIEWS = {
  overview: ['Dashboard', overview], transfers: ['Transfers', transfers], send: ['Send money', send], customers: ['Customers', customers], ids: ['ID checks', ids],
  payments: ['Payments', payments], rates: ['Rates and limits', rates], activity: ['Activity', activity], customer: ['Customer', customer],
};
const TITLES = Object.fromEntries(Object.entries(VIEWS).map(([key, [name]]) => [key, name]));
let drawing = 0;
let counted = false;
export async function render() {
  const mine = ++drawing, [title, view] = VIEWS[state.view];
  // The menu, title and page change at once, before the server answers.
  $('title').textContent = title;
  $('back').hidden = state.view !== 'customer';
  $('q').value = state.q;
  drawNav(TITLES);
  const fill = open(JSON.stringify([address(), state.q, state.status, state.only, state.kyc, state.after]), state.view !== 'rates');
  try {
    const used = JSON.stringify(state.summary);
    const counts = api('/admin/api/summary').then((summary) => { state.summary = summary; });
    if (!counted) await counts;
    let [content] = await Promise.all([view(), counts]);
    // Pages show the counts too, so one that was drawn with old counts is drawn again.
    if (counted && JSON.stringify(state.summary) !== used) content = await view();
    counted = true;
    if (mine !== drawing) return; // a newer click won
    fill([content].flat(3).filter(Boolean));
    drawNav(TITLES);
  } catch (e) {
    if (mine !== drawing) return;
    toast(e.message, true);
    if ($('view').querySelector('.skeleton')) $('view').replaceChildren(empty('This page could not load. Press refresh to try again.'));
  }
}
const address = () => (state.view === 'customer' ? `customer/${encodeURIComponent(state.id)}` : state.view);
export function show(view, set = {}) {
  Object.assign(state, { view, after: [], q: '', status: '', only: '', part: '' }, set);
  if (location.hash.slice(1) !== address()) location.hash = address();
  drawer(false);
  render();
}
// From the address, so a link, a reload and the back button all open the right page.
export function fromAddress() {
  const [view, id] = location.hash.slice(1).split('/');
  if (!Object.hasOwn(VIEWS, view) || (view === 'customer' && !id)) return null;
  try { return [view, id ? { id: decodeURIComponent(id) } : {}]; } catch { return null; }
}
addEventListener('hashchange', () => { const to = fromAddress(); if (to && !$('app').hidden && location.hash.slice(1) !== address()) show(...to); });
$('back').addEventListener('click', () => show('customers'));
$('find').addEventListener('submit', (e) => { e.preventDefault(); show(['customers', 'customer'].includes(state.view) ? 'customers' : 'transfers', { q: $('q').value.trim() }); });
