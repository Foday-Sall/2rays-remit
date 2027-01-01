// a is the deep shade, b the main one, c the pale one. The "go" part moves when the icon is picked.
export const [A, B, C] = ['a', 'b', 'c'].map((s) => `var(--${s})`);
export const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const disc = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
export const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
export const line = (d: string, colour: string, width: number) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const go = (body: string) => `<g class="go">${body}</g>`;
