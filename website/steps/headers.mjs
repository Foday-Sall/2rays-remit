import fs from 'node:fs';
import { here } from './paths.mjs';

export function headers() {
  // No other site may show this page in a frame, and browsers must always use https.
  const safe = `/*
  Content-Security-Policy: frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
`;
  fs.writeFileSync(here('dist/_headers'), ['/fonts/*', '/app.*', '/login/_expo/*', '/login/assets/*'].map((p) => `${p}\n  Cache-Control: public, max-age=31536000, immutable\n`).join('') + safe);
}
