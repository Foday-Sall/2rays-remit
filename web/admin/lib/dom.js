// Everything from the server is added as text, never as HTML, because customers choose their own names.
export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
let toastTimer;
export function toast(text, bad) {
  const t = $('toast');
  t.textContent = text;
  t.className = bad ? 'bad' : '';
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
}
export const empty = (text) => el('div', { className: 'card empty' }, text);
export const act = (label, run, extra = '') => {
  const button = el('button', { className: `btn ${extra}`, type: 'button' }, label);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await run(); } catch (e) { toast(e.message, true); }
    button.disabled = false;
  });
  return button;
};
