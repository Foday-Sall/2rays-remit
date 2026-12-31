import fs from 'node:fs';
import path from 'node:path';
import { transformWithOxc, type Plugin } from 'vite';

const website = path.resolve(import.meta.dirname, '..');
const app = path.resolve(website, '../src');
const web = path.resolve(website, '../web/customer');
const shim = (name: string) => path.join(website, 'src/shim', name);

// Phone-only modules, replaced by web ones.
const SWAP: Record<string, string> = {
  'react-native': shim('react-native.js'),
  'expo-linear-gradient': shim('gradient.js'),
  'react-native-safe-area-context': shim('safe-area.js'),
  '@react-navigation/native': shim('navigation.js'),
  'expo-haptics': shim('haptics.js'),
  '@react-native/assets-registry/registry': shim('assets.js'),
  '@react-native-async-storage/async-storage': shim('storage.js'),
};

const inside = (folder: string, file: string) => !path.relative(folder, file).startsWith('..');

// As in metro.config.js, a file in web/customer takes the place of the one in src. The demo keeps the phone's screen size.
function webCopy(file: string) {
  const name = path.relative(app, file);
  // A demo needs no account and takes no payment.
  if (['limits.js', 'payments.js'].some((f) => name === path.join('services', 'send', f))) return shim(path.basename(name));
  const copy = path.join(web, name);
  return inside(app, file) && name !== path.join('platform', 'window.js') && fs.existsSync(copy) ? copy : file;
}

// Lets this page show the app's own screens. They are imported as @app/...
export const appCode = (): Plugin => ({
  name: 'app-code',
  enforce: 'pre',
  async resolveId(source, importer) {
    if (Object.hasOwn(SWAP, source)) return SWAP[source];
    const own = source.startsWith('@app/');
    const from = importer && !inside(website, importer) && /^[@a-z]/i.test(source) ? path.join(website, 'src/main.tsx') : importer;
    const found = await this.resolve(own ? path.join(app, source.slice(5)) : source, from, { skipSelf: true });
    return found && !found.external && inside(app, found.id) ? webCopy(found.id) : found;
  },
  transform(code, id) {
    const file = id.split('?')[0];
    if (!file.endsWith('.js') || file.includes('node_modules') || ![app, web, shim('')].some((folder) => inside(folder, file))) return null;
    return transformWithOxc(code, file, { lang: 'jsx', jsx: { runtime: 'automatic' } });
  },
});
