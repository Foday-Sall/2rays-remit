// Gives every screen address a page, so a refresh on /app/settings opens the app and not an error.
import fs from 'node:fs';
import path from 'node:path';

const here = (p) => path.resolve(import.meta.dirname, p);
const dist = here('../../website/dist');
const api = new URL(process.env.EXPO_PUBLIC_API_URL || 'https://api.2raysremit.com').origin;

// Only us and Stripe, so code slipped into a page could not send data away.
const rules = [
  "default-src 'self'",
  "script-src 'self' https://js.stripe.com https://*.js.stripe.com",
  "frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com",
  `connect-src 'self' ${api} https://api.stripe.com`,
  "img-src 'self' data: blob: https://*.stripe.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');
const file = path.join(dist, 'login/index.html');
const page = fs.readFileSync(file, 'utf8').replace(/(<meta charset="utf-8" ?\/?>)/, `$1<meta http-equiv="Content-Security-Policy" content="${rules}">`);
if (!page.includes('Content-Security-Policy')) throw new Error('The page changed: its safety rules were not added.');

for (const route of Object.values(JSON.parse(fs.readFileSync(here('platform/paths.json'), 'utf8')))) {
  const target = route === 'login' ? file : path.join(dist, `${route}.html`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, page);
}

// the logo our emails show
fs.copyFileSync(here('email-logo.png'), path.join(dist, 'login/email-logo.png'));
