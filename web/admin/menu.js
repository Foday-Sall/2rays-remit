import { show, state } from './lib/app.js';
import { $, el } from './lib/dom.js';
import { icon } from './lib/icons.js';

const MENU = [['', ['overview', 'transfers', 'send']], ['People', ['customers', 'ids']], ['Money', ['payments', 'rates', 'activity']]];

const pill = el('i', { className: 'pill', 'aria-hidden': 'true' });
let buttons;

// Built once, so the highlight can slide from one section to the next.
function build(titles) {
  buttons = Object.fromEntries(MENU.flatMap(([, keys]) => keys).map((key) => [key,
    el('button', { type: 'button', onclick: () => show(key) }, icon(key), titles[key], el('span', { className: 'count', hidden: true }))]));
  $('nav').replaceChildren(pill, ...MENU.flatMap(([group, keys]) => [group && el('div', { className: 'group' }, group), ...keys.map((key) => buttons[key])].filter(Boolean)));
}

function place() {
  const at = $('nav').querySelector('[aria-current="page"]');
  if (!at || !at.offsetHeight) return;
  pill.style.height = `${at.offsetHeight}px`;
  pill.style.transform = `translateY(${at.offsetTop}px)`;
  requestAnimationFrame(() => pill.classList.add('slides'));
}
document.fonts.ready.then(() => buttons && place());

export function drawNav(titles) {
  if (!buttons) build(titles);
  const s = state.summary, counts = { transfers: s.waiting, ids: s.ids, payments: s.disputes, customers: s.customers };
  const at = state.view === 'customer' ? 'customers' : state.view;
  for (const [key, button] of Object.entries(buttons)) {
    button.setAttribute('aria-current', at === key ? 'page' : 'false');
    const count = button.querySelector('.count');
    count.textContent = counts[key] || '';
    count.hidden = !counts[key];
  }
  place();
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
