// Text is only ever set with textContent, so names and messages can never run as HTML.
export function el(tag, style, text) {
  const node = document.createElement(tag);
  if (style) node.style.cssText = style;
  if (text != null) node.textContent = text;
  return node;
}

let open = 0;
export const sheetOpen = () => open > 0;

// With `hidden` it is built out of sight. The returned close function then has show() and hide().
export function sheet(children, onDismiss, { center = false, width = center ? 340 : 480, padding = '22px 20px', left = 0, hidden = false } = {}) {
  const back = el('div', `visibility:hidden;position:fixed;inset:0;z-index:1000;background:rgba(16,25,56,.45);display:flex;justify-content:center;align-items:${center ? 'center' : 'flex-end'};padding:${center ? '24px' : '0'};padding-left:${left + (center ? 24 : 0)}px`);
  const panel = el('div', `font-family:GTWalsheimRegular,sans-serif;width:100%;max-width:${width}px;max-height:92vh;overflow:auto;box-sizing:border-box;padding:${padding};background:#fff;color:#101938;border-radius:${center ? '22px' : '24px 24px 0 0'}`);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.tabIndex = -1;
  panel.append(...children);
  back.append(panel);
  document.body.append(back);
  let shown = false;
  let before = null;
  const onKey = (e) => e.key === 'Escape' && onDismiss?.();
  back.onclick = (e) => e.target === back && onDismiss?.();
  const show = () => {
    if (shown) return;
    shown = true;
    open += 1;
    before = document.activeElement;
    back.style.visibility = 'visible';
    // Keyboard and screen readers stay in the pop-up.
    panel.setAttribute('aria-label', panel.querySelector('h2')?.textContent || 'Dialog');
    document.getElementById('root')?.setAttribute('inert', '');
    document.addEventListener('keydown', onKey);
    panel.focus();
  };
  const hide = () => {
    if (!shown) return;
    shown = false;
    open -= 1;
    back.style.visibility = 'hidden';
    document.removeEventListener('keydown', onKey);
    if (!open) document.getElementById('root')?.removeAttribute('inert');
    before?.focus?.();
  };
  const close = () => { hide(); back.remove(); };
  if (!hidden) show();
  return Object.assign(close, { show, hide });
}
