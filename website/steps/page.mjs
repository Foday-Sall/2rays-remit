import fs from 'node:fs';
import { here } from './paths.mjs';
import { rules } from './rules.mjs';

export const hasVideo = fs.existsSync(here('intro.mp4'));

// page.html with its safety rules, fonts, script and, when there is one, the video.
export function landingPage({ faces, preloads }, app) {
  const page = fs.readFileSync(here('page.html'), 'utf8')
    .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${rules}">`)
    .replace('/*FONTS*/', () => faces)
    .replace('<style>', () => `${preloads}\n<script src="${app}" defer></script>\n<style>`);
  // intro.mp4 is uploaded by hand, so the video section appears only once it is there.
  const section = `<section id="watch" style="text-align:center"><div class="wrap"><h2>See it in action</h2>
<video controls playsinline preload="none" src="intro.mp4" aria-label="2Rays Remit intro video" style="display:block;width:100%;max-width:360px;aspect-ratio:9/16;margin:30px auto 0;border-radius:28px;background:#101938"></video><button class="btn" id="again" hidden style="border:0;margin-top:16px;font-size:17px;cursor:pointer">Watch again</button></div></section>\n`;
  const html = hasVideo ? page
    .replace('<section id="try">', () => section + '<section id="try">')
    .replace('<a class="btn ghost" href="#how">How it works</a>', '<a class="btn ghost" href="#watch">Watch the video</a>') : page;
  return { page, html };
}
