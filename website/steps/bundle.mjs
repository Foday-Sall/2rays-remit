import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { here } from './paths.mjs';

// Phone-only modules, replaced by web ones.
const swap = {
  'react-native': 'shim/react-native.js',
  'expo-linear-gradient': 'shim/gradient.js',
  'react-native-safe-area-context': 'shim/safe-area.js',
  '@react-navigation/native': 'shim/navigation.js',
  'expo-haptics': 'shim/haptics.js',
  '@react-native/assets-registry/registry': 'shim/assets.js',
  '@react-native-async-storage/async-storage': 'shim/storage.js',
};

// The phone screens shown on the page, as one script.
export async function bundle() {
  const out = await esbuild.build({
    entryPoints: [here('demo.js')], bundle: true, write: false, minify: true, format: 'iife', jsx: 'automatic',
    loader: { '.js': 'jsx' }, mainFields: ['browser', 'module', 'main'], nodePaths: [here('node_modules')],
    // A second copy of React breaks the page.
    alias: Object.fromEntries(['react', 'react-dom', 'react-native-svg'].map((n) => [n, here(`node_modules/${n}`)])),
    resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
    define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}', __DEV__: 'false', global: 'window' },
    plugins: [{ name: 'swap', setup(build) {
      build.onResolve({ filter: /.*/ }, (a) => (Object.hasOwn(swap, a.path) ? { path: here(swap[a.path]) } : undefined));
      build.onResolve({ filter: /services\/send\/limits$/ }, () => ({ path: here('shim/limits.js') }));
      // the demo is a phone in a frame, so it must not use the web app's laptop layout
      build.onResolve({ filter: /platform\/window$/ }, () => ({ path: here('../src/platform/window.js') }));
    } }, { name: 'web-folder', setup(build) {
      // As in metro.config.js, but the demo keeps the phone's screen size.
      build.onLoad({ filter: /[\\/]src[\\/](platform|services)[\\/].+\.js$/ }, (a) => {
        const web = path.join(here('../web/customer'), path.relative(here('../src'), a.path));
        if (a.path.endsWith(path.join('platform', 'window.js')) || !fs.existsSync(web)) return undefined;
        return { contents: fs.readFileSync(web, 'utf8'), loader: 'jsx', resolveDir: path.dirname(web) };
      });
    } }],
  });
  return out.outputFiles[0].text;
}
