import fs from 'node:fs';
import woff2 from 'wawoff2';
import { here } from './paths.mjs';
import { save } from './save.mjs';

export async function fonts() {
  // one at a time, and copied: the converter reuses its memory between calls
  const fonts = [];
  for (const name of ['Regular', 'Bold', 'Black']) {
    const ttf = fs.readFileSync(here(`../assets/fonts/GTWalsheim${name}.ttf`));
    fonts.push({ name, url: save(`fonts/GTWalsheim${name}`, 'woff2', Buffer.from(await woff2.compress(ttf))) });
  }
  const faces = fonts.map((f) => `@font-face{font-family:GTWalsheim${f.name};src:url(${f.url}) format('woff2');font-display:swap}`).join('');
  const preloads = fonts.map((f) => `<link rel="preload" href="${f.url}" as="font" type="font/woff2" crossorigin>`).join('');
  return { faces, preloads };
}
