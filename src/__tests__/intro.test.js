// Guards the logo intro Lottie played on the splash screen.
const intro = require('../../assets/lottie/logo_intro.json');

const shapesOf = (node, out = []) => {
  if (Array.isArray(node)) node.forEach((n) => shapesOf(n, out));
  else if (node && typeof node === 'object') {
    if (node.v && node.i && node.o) out.push(node);
    Object.values(node).forEach((n) => shapesOf(n, out));
  }
  return out;
};

test('intro is short: about two seconds at 60 fps', () => {
  expect(intro.fr).toBe(60);
  expect(intro.op / intro.fr).toBeGreaterThan(1.5);
  expect(intro.op / intro.fr).toBeLessThanOrEqual(2.5);
});

test('every path has one in/out tangent per point', () => {
  const shapes = shapesOf(intro.layers);
  expect(shapes.length).toBeGreaterThan(20);
  shapes.forEach((s) => {
    expect(s.i).toHaveLength(s.v.length);
    expect(s.o).toHaveLength(s.v.length);
  });
});

test('layers fit the timeline and the shine sits right under its matte', () => {
  intro.layers.forEach((l) => expect(l.op).toBeLessThanOrEqual(intro.op));
  const shine = intro.layers.findIndex((l) => l.tt === 1);
  expect(shine).toBeGreaterThan(0);
  expect(intro.layers[shine - 1].td).toBe(1);
});
