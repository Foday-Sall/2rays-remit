import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const MOST = 200;

test(`every code file stays under ${MOST} lines, so each one keeps a single job`, () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(js|mjs|cjs|ts|tsx|css|sql|sh)$/.test(f) && !/^(android|ios)\//.test(f) && fs.existsSync(path.join(root, f)));
  expect(files.length).toBeGreaterThan(100);
  const long = files.map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8').split('\n').length - 1]).filter(([, lines]) => lines >= MOST);
  expect(long).toEqual([]);
});
