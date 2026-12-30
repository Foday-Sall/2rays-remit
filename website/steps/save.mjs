import fs from 'node:fs';
import crypto from 'node:crypto';
import { here } from './paths.mjs';

// Files are named after their content, so browsers can keep them for a year.
export const save = (name, ext, data) => {
  const file = `${name}.${crypto.createHash('sha256').update(data).digest('hex').slice(0, 8)}.${ext}`;
  fs.writeFileSync(here(`dist/${file}`), data);
  return `/${file}`;
};
