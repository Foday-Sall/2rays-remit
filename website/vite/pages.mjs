// Writes each page's text into its HTML file, so it shows before any script has loaded.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const here = (p) => path.resolve(import.meta.dirname, '..', p);
const { pages } = await import(pathToFileURL(here('dist-pages/server.js')).href);
const shell = fs.readFileSync(here('dist/index.html'), 'utf8');
const safe = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

for (const { file, title, description, html, live } of pages) {
  const about = description ? `\n    <meta name="description" content="${safe(description)}">` : '';
  const page = shell
    .replace(/<title>.*<\/title>/, () => `<title>${safe(title)}</title>${about}`)
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
  // The legal pages are only text and need no script.
  fs.writeFileSync(here(`dist/${file}`), live ? page : page.replace(/\s*<script type="module".*?<\/script>|\s*<link rel="modulepreload"[^>]*>/g, ''));
}
fs.rmSync(here('dist-pages'), { recursive: true });
console.log('built', pages.map((p) => p.file).join(', '));
