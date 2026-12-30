// Small graphs, drawn at the width they are given so the words stay readable on a phone.
// Everything is set as an attribute or as text, never as HTML.
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, props, ...children) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  node.append(...children);
  return node;
};
const div = (className) => Object.assign(document.createElement('div'), { className });

// Round numbers for the side of a graph, at most four steps.
function scale(max) {
  for (let ten = 1; ; ten *= 10) for (const n of [1, 2, 3, 4, 5]) if (max / (n * ten) <= 4) return { step: n * ten, top: Math.max(1, Math.ceil(max / (n * ten))) * n * ten };
}

function drawn(box, draw) {
  let last = 0;
  new ResizeObserver(() => { const w = Math.floor(box.clientWidth); if (w && w !== last) { last = w; draw(w); } }).observe(box);
  return box;
}

// data: [{ value, label, tip }]. label goes under the bar where there is room; tip is read out and shown on touch.
export function bars(data, { format, height = 230, about }) {
  const box = div('chart'), tip = div('tip');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', about);
  tip.hidden = true;
  return drawn(box, (w) => {
    const max = Math.max(...data.map((d) => d.value)), { step, top } = scale(max), n = data.length;
    const [L, T, B] = [format(top).length * 8 + 12, 24, 24], slot = (w - L) / n, bar = Math.min(24, slot * 0.68);
    const y = (v) => T + (height - T - B) * (1 - v / top), peak = data.findIndex((d) => d.value === max), every = Math.ceil(62 / slot);
    const plot = svg('svg', { width: w, height, viewBox: `0 0 ${w} ${height}` });
    for (let v = 0; v <= top; v += step) {
      const mark = svg('text', { x: L - 10, y: y(v) + 4, 'text-anchor': 'end' }, format(v));
      plot.append(svg('line', { x1: L, x2: w, y1: y(v), y2: y(v) }), mark);
    }
    data.forEach((d, i) => {
      const x = L + slot * i + slot / 2, h = y(0) - y(d.value), r = Math.min(4, h), g = svg('g', { class: i === n - 1 ? 'bar now' : 'bar', tabindex: 0, role: 'img', 'aria-label': d.tip });
      if (h > 0) g.append(svg('path', { d: `M${x - bar / 2} ${y(0)}v${r - h}q0-${r} ${r}-${r}h${bar - 2 * r}q${r} 0 ${r} ${r}v${h - r}z` }));
      g.append(svg('rect', { x: x - slot / 2, y: T, width: slot, height: height - T - B, fill: 'transparent' }));
      if (max && i === peak) { const text = format(d.value), half = text.length * 4.2; g.append(svg('text', { class: 'peak', x: Math.min(x, w - half), y: y(d.value) - 8, 'text-anchor': 'middle' }, text)); }
      const show = () => { tip.textContent = d.tip; tip.hidden = false; tip.style.top = `${Math.max(0, y(d.value) - 40)}px`; tip.style.left = `${Math.min(Math.max(0, x - tip.offsetWidth / 2), w - tip.offsetWidth)}px`; };
      const hide = () => { tip.hidden = true; };
      for (const e of ['pointerenter', 'focus', 'click']) g.addEventListener(e, show);
      for (const e of ['pointerleave', 'blur']) g.addEventListener(e, hide);
      plot.append(g);
      if ((n - 1 - i) % every === 0) { const last = i === n - 1; plot.append(svg('text', { x: last ? Math.min(w, x + 18) : x, y: height - 4, 'text-anchor': last ? 'end' : 'middle' }, d.label)); }
    });
    box.replaceChildren(plot, tip);
    if (!max) { const none = div('none'); none.textContent = 'Nothing here yet'; box.append(none); }
  });
}

// A line with no numbers, for the small cards. The card says the number.
export function spark(values) {
  const box = div('spark'), h = 52;
  box.setAttribute('aria-hidden', 'true');
  return drawn(box, (w) => {
    const top = Math.max(...values, 1), x = (i) => 3 + (w - 9) * i / (values.length - 1), y = (v) => 5 + (h - 9) * (1 - v / top);
    const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), end = values.length - 1;
    box.replaceChildren(svg('svg', { width: w, height: h }, svg('path', { class: 'wash', d: `${line}V${h}H3Z` }), svg('path', { class: 'line', d: line }), svg('circle', { cx: x(end), cy: y(values[end]), r: 4 })));
  });
}
