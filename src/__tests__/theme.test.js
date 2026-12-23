// Keeps screens on the shared theme: these one-off colors were replaced by tokens from src/theme.js.
const fs = require('fs');
const path = require('path');

const BANNED = ["#111111", "#14275E", "#16316D", "#17191E", "#19326C", "#202124", "#2D3A8C", "#2DBADD", "#46506B", "#4F40E2", "#5B4DE8", "#5F6368", "#A0ACC0", "#C5CEE3", "#C9D6EE", "#D6D3FA", "#D6DEF4", "#DCE4F2", "#DDE3EE", "#DDE3EF", "#E4EAF3", "#E4EDFB", "#EEF1F6", "#EEF1F8", "#EEF4FF", "#EFF2F6", "#F7F8FC"];
const SKIP = ['Welcome.js', 'GoogleIcon.js', 'TransferIllustration.js', 'Logo.js', 'RemitLogo.js'];

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return files(full);
    return e.name.endsWith('.js') && !SKIP.includes(e.name) ? [full] : [];
  });
}

test('screens and components use theme colors instead of one-off shades', () => {
  const root = path.join(__dirname, '..');
  const offenders = [];
  for (const file of [...files(path.join(root, 'screens')), ...files(path.join(root, 'components'))]) {
    const text = fs.readFileSync(file, 'utf8').toUpperCase();
    for (const color of BANNED) if (text.includes(color)) offenders.push(path.basename(file) + ' ' + color);
  }
  expect(offenders).toEqual([]);
});
