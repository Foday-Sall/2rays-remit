import fs from 'node:fs';
import { here } from './paths.mjs';

export const iconLinks = '<link rel="icon" type="image/svg+xml" href="favicon.svg"><link rel="apple-touch-icon" href="favicon.png">';

export function icons() {
  // the logo without its wordmark, which is unreadable at tab size
  const mark = fs.readFileSync(here('../src/icons/brand/remitLogo.js'), 'utf8').match(/<path id="(arch|swoosh)"[^>]*\/>/g).join('');
  fs.writeFileSync(here('dist/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 13 740 740"><style>@media(prefers-color-scheme:dark){#swoosh{fill:#fff}}</style>${mark}</svg>`);
  fs.copyFileSync(here('../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'), here('dist/favicon.png'));
}
