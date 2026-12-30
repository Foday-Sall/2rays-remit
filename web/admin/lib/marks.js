import { el } from './dom.js';
import { STATUS } from './words.js';

export const badge = (status) => { const [label, tone] = STATUS[status] || [status, 'amber']; return el('span', { className: `badge ${tone}` }, label); };
export const face = (name, big) => el('span', { className: `face${big ? ' big' : ''}`, 'aria-hidden': 'true' }, (name || '?').split(/[\s@]+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase());
export const title = (text, note) => el('div', {}, el('h2', {}, text), note && el('div', { className: 'muted' }, note));
export const meter = (part, hot) => { const fill = el('i', { className: hot ? 'hot' : '' }); fill.style.width = `${Math.min(100, Math.max(0, part * 100))}%`; return el('span', { className: 'meter' }, fill); };

// The same words and marks as in the customer's app.
const OUTCOME = { DELIVERED: ['Completed', 'ok'], PAID: ['Pending', 'wait'], PAYOUT_PENDING: ['Pending', 'wait'], PAYOUT_FAILED: ['Failed', 'bad'], REFUNDED: ['Refunded', 'back'], CREATED: ['Not paid', 'back'], EXPIRED: ['Not paid', 'back'] };
const MARKS = { ok: 'm4.5 8.200 2.400 2.400 4.600-5', wait: 'M8 4.500V8l2.300 1.500', bad: 'm5.500 5.500 5 5m0-5-5 5', back: 'M5 6.500h4.500a2.200 2.200 0 0 1 0 4.500H6M6.800 4.500 4.800 6.500l2 2' };
export const outcome = (status) => {
  const [label, mark] = OUTCOME[status] || [status, 'wait'], sign = el('i', {});
  sign.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.500"/><path d="${MARKS[mark]}"/></svg>`;
  return el('span', { className: `outcome ${mark}` }, sign, el('span', {}, label));
};

export function standing(c, monthly) {
  const [label, tone] = c.blocked ? ['Stopped', 'red'] : c.kyc === 'pending' ? ['ID to review', 'amber'] : c.kyc === 'rejected' ? ['ID rejected', 'red'] : c.idNeeded && c.kyc !== 'approved' ? ['No ID yet', '']
    : c.month_cents / 100 >= monthly * 0.9 ? ['Close to limit', 'amber'] : c.max_usd || c.daily_usd || c.monthly_usd ? ['Own limits', 'blue'] : ['Can send', 'green'];
  return el('span', { className: `badge ${tone}` }, label);
}
