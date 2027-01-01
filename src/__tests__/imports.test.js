// Metro builds even when a file imports a name that does not exist. This catches it.
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');

const root = path.join(__dirname, '../..');
const src = path.join(root, 'src');
const web = path.join(root, 'web/customer');

const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const full = path.join(dir, e.name);
  if (e.isDirectory()) return e.name === '__tests__' ? [] : files(full);
  return e.name.endsWith('.js') ? [full] : [];
});
const read = (file) => parse(fs.readFileSync(file, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }).program.body;

function exportsOf(file) {
  return read(file).flatMap((n) => {
    if (n.type === 'ExportDefaultDeclaration') return ['default'];
    if (n.type === 'ExportAllDeclaration') return exportsOf(find(file, n.source.value));
    if (n.type !== 'ExportNamedDeclaration') return [];
    if (!n.declaration) return n.specifiers.map((s) => s.exported.name);
    return n.declaration.declarations ? n.declaration.declarations.flatMap((d) => (d.id.properties || [d]).map((p) => (p.id || p.value).name)) : [n.declaration.id.name];
  });
}

function find(from, request) {
  const base = path.resolve(path.dirname(from), request);
  return [base, `${base}.js`, `${base}.json`, path.join(base, 'index.js')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

// On the web, a file in web/customer takes the place of the one in src.
const webCopy = (file) => {
  const copy = path.join(web, path.relative(src, file));
  return !path.relative(src, file).startsWith('..') && fs.existsSync(copy) ? copy : file;
};

test.each([['phone', (f) => f, files(src)], ['web', webCopy, [...files(src).map(webCopy), ...files(web)]]])('every %s import exists', (_, pick, all) => {
  const missing = [];
  for (const file of new Set(all)) {
    for (const n of read(file)) {
      if (!n.source || !n.source.value.startsWith('.')) continue;
      const found = find(file, n.source.value);
      const target = found && pick(found);
      const where = `${path.relative(root, file)} imports ${n.source.value}`;
      if (!target) missing.push(where);
      else if (target.endsWith('.js') && n.specifiers) {
        const has = exportsOf(target);
        for (const s of n.specifiers) {
          const name = s.type === 'ImportDefaultSpecifier' ? 'default' : s.imported?.name || s.local?.name;
          if (s.type !== 'ImportNamespaceSpecifier' && s.type !== 'ExportNamespaceSpecifier' && !has.includes(name)) missing.push(`${where}: ${name}`);
        }
      }
    }
  }
  expect(missing).toEqual([]);
});
