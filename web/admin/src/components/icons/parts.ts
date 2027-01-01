// Small drawing helpers. The "go" part moves when the icon is picked.
export const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const disc = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
export const shape = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, colour: string, width: number, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const word = (x: number, y: number, size: number, fill: string, text: string) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" font-family="sans-serif" text-anchor="middle" fill="${fill}">${text}</text>`;
export const go = (body: string) => `<g class="go">${body}</g>`;
export const shadow = (w: number, x = 32) => `<ellipse cx="${x}" cy="60.5" rx="${w}" ry="2.4" fill="#14172b" opacity=".14"/>`;
export const [BLUE, SKY, RED, ORANGE, GOLD, STEEL, PAPER, LEATHER, DARK, MINT] = ['blue', 'sky', 'red', 'orange', 'gold', 'steel', 'paper', 'leather', 'dark', 'mint'].map((m) => `url(#ic-${m})`);
