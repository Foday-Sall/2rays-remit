import { show, state } from './lib/app.js';
import { $, el } from './lib/dom.js';
import { icon } from './lib/icons.js';

const MENU = [['', ['overview', 'transfers', 'send']], ['People', ['customers', 'ids']], ['Money', ['payments', 'rates', 'activity']]];

let drawnNav = '';
export function drawNav(titles) {
  const s = state.summary, counts = { transfers: s.waiting, ids: s.ids, payments: s.disputes, customers: s.customers }, at = state.view === 'customer' ? 'customers' : state.view;
  const now = JSON.stringify([at, counts]);
  if (now === drawnNav) return;
  drawnNav = now;
  $('nav').replaceChildren(...MENU.flatMap(([group, keys]) => [group && el('div', { className: 'group' }, group), ...keys.map((key) =>
    el('button', { type: 'button', 'aria-current': at === key ? 'page' : 'false', onclick: () => show(key) }, icon(key), titles[key], counts[key] ? el('span', { className: 'count' }, counts[key].toLocaleString('en-US')) : null))]).filter(Boolean));
}

// While the phone menu is open, the page behind it cannot be used.
export function drawer(open) {
  $('app').classList.toggle('open', open);
  $('scrim').hidden = !open;
  $('content').inert = open;
  $('menu').setAttribute('aria-expanded', String(open));
}
$('menu').addEventListener('click', () => { drawer(true); $('nav').querySelector('[aria-current="page"]')?.focus(); });
$('scrim').addEventListener('click', () => drawer(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('app').classList.contains('open')) { drawer(false); $('menu').focus(); } });
addEventListener('resize', () => { if (innerWidth >= 900) drawer(false); });
