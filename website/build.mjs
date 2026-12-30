import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import woff2 from 'wawoff2';

const here = (p) => path.resolve(import.meta.dirname, p);
// Phone-only modules, replaced by web ones.
const swap = {
  'react-native': 'shim/react-native.js',
  'expo-linear-gradient': 'shim/gradient.js',
  'react-native-safe-area-context': 'shim/safe-area.js',
  '@react-navigation/native': 'shim/navigation.js',
  'expo-haptics': 'shim/haptics.js',
  '@react-native/assets-registry/registry': 'shim/assets.js',
  '@react-native-async-storage/async-storage': 'shim/storage.js',
};

const out = await esbuild.build({
  entryPoints: [here('demo.js')], bundle: true, write: false, minify: true, format: 'iife', jsx: 'automatic',
  loader: { '.js': 'jsx' }, mainFields: ['browser', 'module', 'main'], nodePaths: [here('node_modules')],
  // A second copy of React breaks the page.
  alias: Object.fromEntries(['react', 'react-dom', 'react-native-svg'].map((n) => [n, here(`node_modules/${n}`)])),
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}', __DEV__: 'false', global: 'window' },
  plugins: [{ name: 'swap', setup(build) {
    build.onResolve({ filter: /.*/ }, (a) => (Object.hasOwn(swap, a.path) ? { path: here(swap[a.path]) } : undefined));
    build.onResolve({ filter: /services\/limits$/ }, () => ({ path: here('shim/limits.js') }));
    // the demo is a phone in a frame, so it must not use the web app's laptop layout
    build.onResolve({ filter: /platform\/window$/ }, () => ({ path: here('../src/platform/window.js') }));
  } }, { name: 'web-folder', setup(build) {
    // As in metro.config.js, but the demo keeps the phone's screen size.
    build.onLoad({ filter: /[\\/]src[\\/](platform|services)[\\/][^\\/]+\.js$/ }, (a) => {
      const web = path.join(here('../web/customer'), path.relative(here('../src'), a.path));
      if (a.path.endsWith(path.join('platform', 'window.js')) || !fs.existsSync(web)) return undefined;
      return { contents: fs.readFileSync(web, 'utf8'), loader: 'jsx', resolveDir: path.dirname(web) };
    });
  } }],
});

// files are named after their content, so browsers can keep them for a year
fs.rmSync(here('dist'), { recursive: true, force: true });
fs.mkdirSync(here('dist/fonts'), { recursive: true });
const save = (name, ext, data) => {
  const file = `${name}.${crypto.createHash('sha256').update(data).digest('hex').slice(0, 8)}.${ext}`;
  fs.writeFileSync(here(`dist/${file}`), data);
  return `/${file}`;
};
// one at a time, and copied: the converter reuses its memory between calls
const fonts = [];
for (const name of ['Regular', 'Bold', 'Black']) {
  const ttf = fs.readFileSync(here(`../assets/fonts/GTWalsheim${name}.ttf`));
  fonts.push({ name, url: save(`fonts/GTWalsheim${name}`, 'woff2', Buffer.from(await woff2.compress(ttf))) });
}
const faces = fonts.map((f) => `@font-face{font-family:GTWalsheim${f.name};src:url(${f.url}) format('woff2');font-display:swap}`).join('');
const preloads = fonts.map((f) => `<link rel="preload" href="${f.url}" as="font" type="font/woff2" crossorigin>`).join('');
const app = save('app', 'js', out.outputFiles[0].text);
// This page may load only its own files, and read today's rate from our server.
const rules = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src https://api.2raysremit.com; base-uri 'none'; form-action 'none'";
const page = fs.readFileSync(here('page.html'), 'utf8')
  .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${rules}">`)
  .replace('/*FONTS*/', () => faces)
  .replace('<style>', () => `${preloads}\n<script src="${app}" defer></script>\n<style>`);
// intro.mp4 is uploaded by hand, so the video section appears only once it is there.
const section = `<section id="watch" style="text-align:center"><div class="wrap"><h2>See it in action</h2>
<video controls playsinline preload="none" src="intro.mp4" aria-label="2Rays Remit intro video" style="display:block;width:100%;max-width:360px;aspect-ratio:9/16;margin:30px auto 0;border-radius:28px;background:#101938"></video><button class="btn" id="again" hidden style="border:0;margin-top:16px;font-size:17px;cursor:pointer">Watch again</button></div></section>\n`;
const hasVideo = fs.existsSync(here('intro.mp4'));
const html = hasVideo ? page
  .replace('<section id="try">', () => section + '<section id="try">')
  .replace('<a class="btn ghost" href="#how">How it works</a>', '<a class="btn ghost" href="#watch">Watch the video</a>') : page;
// No other site may show this page in a frame, and browsers must always use https.
const safe = `/*
  Content-Security-Policy: frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
`;
fs.writeFileSync(here('dist/_headers'), ['/fonts/*', '/app.*', '/login/_expo/*', '/login/assets/*'].map((p) => `${p}\n  Cache-Control: public, max-age=31536000, immutable\n`).join('') + safe);
// the logo without its wordmark, which is unreadable at tab size
const mark = fs.readFileSync(here('../src/icons/remitLogo.js'), 'utf8').match(/<path id="(arch|swoosh)"[^>]*\/>/g).join('');
fs.writeFileSync(here('dist/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 13 740 740"><style>@media(prefers-color-scheme:dark){#swoosh{fill:#fff}}</style>${mark}</svg>`);
const icon = '<link rel="icon" type="image/svg+xml" href="favicon.svg"><link rel="apple-touch-icon" href="favicon.png">';
fs.writeFileSync(here('dist/index.html'), html.replace('</title>', () => `</title>\n${icon}`));
fs.copyFileSync(here('../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'), here('dist/favicon.png'));
if (hasVideo) fs.copyFileSync(here('intro.mp4'), here('dist/intro.mp4'));
// Terms and privacy as plain pages, readable without an account.
const { LEGAL, LEGAL_DATE } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(here('../src/data/legalText.js'), 'utf8')));
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const style = page.match(/<style>[\s\S]*?<\/style>/)[0].replace('/*FONTS*/', () => faces);
for (const [name, doc] of Object.entries(LEGAL)) {
  const body = doc.sections.map(([heading, text]) => `<h3 style="margin:28px 0 8px">${escape(heading)}</h3><p>${escape(text)}</p>`).join('\n');
  fs.writeFileSync(here(`dist/${name}.html`), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${rules}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(doc.title)} · 2Rays Remit</title>
${icon}
${style}
</head>
<body>
<main><div class="wrap" style="max-width:780px;padding-top:32px;padding-bottom:56px">
<a href="/" style="color:var(--blue)">2Rays Remit</a>
<h2 style="margin:20px 0 6px">${escape(doc.title)}</h2>
<p class="small">Last updated ${LEGAL_DATE}</p>
${body}
</div></main>
</body>
</html>
`);
}
console.log('built', (page.length / 1024).toFixed(0), 'KB');
