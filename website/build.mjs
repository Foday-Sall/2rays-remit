// Builds the landing page into dist. Each step is in steps/.
import fs from 'node:fs';
import { here } from './steps/paths.mjs';
import { bundle } from './steps/bundle.mjs';
import { save } from './steps/save.mjs';
import { fonts } from './steps/fonts.mjs';
import { landingPage, hasVideo } from './steps/page.mjs';
import { headers } from './steps/headers.mjs';
import { icons, iconLinks } from './steps/icons.mjs';
import { legalPages } from './steps/legal.mjs';

const script = await bundle();
fs.rmSync(here('dist'), { recursive: true, force: true });
fs.mkdirSync(here('dist/fonts'), { recursive: true });
const type = await fonts();
const { page, html } = landingPage(type, save('app', 'js', script));
headers();
icons();
fs.writeFileSync(here('dist/index.html'), html.replace('</title>', () => `</title>\n${iconLinks}`));
if (hasVideo) fs.copyFileSync(here('intro.mp4'), here('dist/intro.mp4'));
await legalPages(page, type.faces);
console.log('built', (page.length / 1024).toFixed(0), 'KB');
