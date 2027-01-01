// a is the deep shade, b the main one, c the pale one. The "go" part moves when its section is picked.
const [A, B, C] = ['a', 'b', 'c'].map((s) => `var(--${s})`);
const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const disc = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const go = (body: string) => `<g class="go">${body}</g>`;
export const ICONS = {
  overview: rect(3.5, 3.5, 11.5, 15, 3.5, B) + rect(17, 3.5, 11.5, 9, 3.5, C) + go(rect(17, 14.5, 11.5, 14, 3.5, A)) + rect(3.5, 20.5, 11.5, 8, 3.5, C),
  transfers: go(shape('M5 8h14V4.6c0-1 1.1-1.5 1.9-.9l7.4 6.1c.6.5.6 1.4 0 1.9l-7.4 6.1c-.8.6-1.9.1-1.9-.9V13.5H5a2.75 2.75 0 0 1 0-5.5Z', B))
    + shape('M27 20.5H14v-3.2c0-1-1.100-1.500-1.900-.9l-7.400 5.8c-.6.5-.6 1.4 0 1.9l7.4 5.8c.8.6 1.900.1 1.900-.9V25.800h13a2.650 2.650 0 0 0 0-5.300Z', A),
  ids: rect(2.5, 6, 27, 20, 4.5, C) + shape('M7 6h18a4.5 4.5 0 0 1 4.5 4.5V12h-27v-1.500A4.500 4.500 0 0 1 7 6Z', B) + disc(10, 17, 3.3, A) + shape('M4.800 24c.5-2.600 2.600-3.800 5.200-3.800s4.700 1.200 5.200 3.800Z', A)
    + rect(18, 15.5, 8.5, 2.4, 1.2, B) + go(disc(22.500, 23, 6, A) + '<path d="m19.800 23 1.900 1.900 3.500-3.600" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>'),
  signins: go('<path d="M9.500 15v-4.500a6.500 6.500 0 0 1 13 0V15" fill="none" stroke="var(--a)" stroke-width="3.400" stroke-linecap="round"/>')
    + rect(4.5, 13, 23, 16, 5, B) + shape('M4.500 22h23v2a5 5 0 0 1-5 5h-13a5 5 0 0 1-5-5Z', A) + disc(16, 20.5, 4.6, C) + rect(14.700, 19, 2.6, 5, 1.3, A),
  send: go(shape('M28.600 3.500 3.900 12.600c-1.300.5-1.300 2.300 0 2.800l9.100 3.600Z', B) + shape('M28.600 3.500 17 28c-.6 1.200-2.300 1.100-2.700-.2L13 19Z', A) + shape('m13 19 15.600-15.500L17 22.500l-3.400 4.500Z', C)),
  payments: rect(2.5, 6, 27, 20, 4.5, B) + rect(2.5, 10, 27, 4.4, 0, A) + rect(6.5, 18, 8, 3, 1.5, C) + go(disc(21, 20, 3.4, C) + disc(24.6, 20, 3.4, A)),
  rates: disc(16, 16, 13.500, B) + disc(16, 16, 10, C) + go('<path d="M19.800 11.800c-.8-1.100-2.100-1.700-3.700-1.700-2.100 0-3.600 1.100-3.600 2.800 0 3.900 7.500 2.200 7.500 6.200 0 1.800-1.600 3-3.900 3-1.800 0-3.300-.7-4.100-1.900M16 7.800v16.400" fill="none" stroke="var(--a)" stroke-width="2.400" stroke-linecap="round"/>'),
  customers: disc(22.500, 10.500, 4.200, C) + shape('M22.500 16.500c4.800 0 8 3.200 8 8 0 .9-.7 1.500-1.500 1.500H17v-8c1.500-1 3.400-1.500 5.500-1.500Z', C)
    + go(shape('M12 17.500c-6 0-10 3.800-10 9.500 0 1.100.900 2 2 2h16c1.100 0 2-.9 2-2 0-5.700-4-9.500-10-9.500Z', A) + disc(12, 11.500, 6, B)),
  activity: rect(3, 4, 26, 24, 5, C) + shape('M8 4h16a5 5 0 0 1 5 5v1H3V9a5 5 0 0 1 5-5Z', B)
    + go('<path d="M6.500 20h4.200l2.600-5.500 4.400 10 2.800-6.500 1.500 2h3.500" fill="none" stroke="var(--a)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'),
};
