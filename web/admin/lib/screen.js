import { $, el } from './dom.js';

// What is on screen. A page seen before shows at once, and is brought up to date behind it.
const seen = new Map();
let typed = false;
$('view').addEventListener('input', () => { typed = true; });
$('view').addEventListener('scroll', () => $('content').classList.toggle('scrolled', $('view').scrollTop > 4), { passive: true });

const waiting = () => [el('div', { className: 'skeleton', role: 'status', 'aria-label': 'Loading' }, el('i', {}), el('i', {}), el('i', {}))];

function paint(nodes, enter) {
  $('view').classList.toggle('enter', enter);
  $('view').replaceChildren(...nodes);
}

// Opens a place in the dashboard. Gives back what to call with the new content once it has arrived.
let here = '';
// Settings are never shown from memory: saving an old form would undo a newer change.
export function open(key, remember = true) {
  const keep = (nodes) => remember && seen.set(key, nodes);
  if (key === here) return (nodes) => { keep(nodes); paint(nodes, false); };
  here = key;
  const before = seen.get(key);
  paint(before || waiting(), true);
  // A form left half filled starts clean, so an old amount is never sent by mistake.
  $('view').querySelectorAll('form').forEach((form) => form.reset());
  $('view').scrollTop = 0;
  typed = false;
  return (nodes) => {
    keep(nodes);
    // Never wipe what is being typed into a page that was already showing.
    if (!(before && typed)) paint(nodes, !before);
  };
}
