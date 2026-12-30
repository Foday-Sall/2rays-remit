import { render, state } from './app.js';
import { el } from './dom.js';

// state.after holds the last row of each page already passed.
export const pager = (rows, id = 'id') => (state.after.length > 0 || rows.length === 50) && el('div', { className: 'pager' },
  el('button', { className: 'btn', disabled: !state.after.length, onclick: () => { state.after = state.after.slice(0, -1); render(); } }, 'Previous'),
  el('button', { className: 'btn', disabled: rows.length < 50, onclick: () => { state.after = [...state.after, rows.at(-1)[id]]; render(); } }, 'Next'));
export const pageStart = () => state.after.at(-1) ?? '';

// choices: [value, label, count]
export const chips = (label, choices, now, pick) => el('div', { className: 'chips', role: 'group', 'aria-label': label }, choices.map(([value, text, count]) =>
  el('button', { type: 'button', className: 'chip', 'aria-pressed': String(value === now), onclick: () => pick(value) }, text, count === undefined ? null : el('em', {}, String(count)))));
export const filterBy = (key) => (value) => { state[key] = value; state.after = []; render(); };
