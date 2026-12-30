// Gives every screen address a page, so a refresh on /app/settings opens the app and not an error.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(import.meta.dirname, '../../website/dist');
const screens = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'platform/paths.json'), 'utf8'));
for (const route of Object.values(screens)) {
  if (route === 'login') continue; // the app's own index.html is there
  const file = path.join(dist, `${route}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.copyFileSync(path.join(dist, 'login/index.html'), file);
}

// the logo the welcome email shows
fs.copyFileSync(path.resolve(import.meta.dirname, 'email-logo.png'), path.join(dist, 'login/email-logo.png'));
