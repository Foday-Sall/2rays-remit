// Tiny helpers for the two things the web needs that React Native Web lacks: a bottom sheet and pop-ups.
// Text is only ever set with textContent, so names and messages can never run as HTML.
export function el(tag, style, text) {
  const node = document.createElement(tag);
  if (style) node.style.cssText = style;
  if (text != null) node.textContent = text;
  return node;
}

export function sheet(children, onDismiss, { center = false } = {}) {
  const back = el('div', `position:fixed;inset:0;z-index:1000;background:rgba(16,25,56,.45);display:flex;justify-content:center;align-items:${center ? 'center' : 'flex-end'};padding:${center ? '24px' : '0'}`);
  const panel = el('div', `font-family:GTWalsheimRegular,sans-serif;width:100%;max-width:${center ? 340 : 480}px;max-height:92vh;overflow:auto;box-sizing:border-box;padding:22px 20px;background:#fff;color:#101938;border-radius:${center ? '22px' : '24px 24px 0 0'}`);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.tabIndex = -1;
  panel.append(...children);
  back.append(panel);
  const before = document.activeElement;
  const onKey = (e) => e.key === 'Escape' && onDismiss?.();
  back.onclick = (e) => e.target === back && onDismiss?.();
  document.addEventListener('keydown', onKey);
  document.body.append(back);
  panel.focus();
  return () => { document.removeEventListener('keydown', onKey); back.remove(); before?.focus?.(); };
}
