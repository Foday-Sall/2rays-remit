import { $, el } from './dom.js';

// Asks before anything that moves money or changes an account. Gives back the typed text, true, or null.
// With fields ([key, label, value, hint, picks]) it gives back what was typed in each.
export function ask(title, message, { yes, danger, input, fields = [] } = {}) {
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

// A picture that opens larger, by mouse or keyboard.
export const photo = (src, alt, open) => el('img', { src, alt, tabIndex: 0, role: 'button', onclick: open, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } } });
export const zoom = (src, alt) => { $('dialog').replaceChildren(el('img', { src, alt }), el('form', { method: 'dialog', className: 'actions' }, el('button', { className: 'btn' }, 'Close'))); $('dialog').showModal(); };
