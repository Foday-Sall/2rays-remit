// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Coinbase CDP packages (@coinbase/cdp-core, @coinbase/cdp-hooks) ship as
// ESM-only with package.json `exports` maps (including a `react-native`
// condition). Metro needs package exports enabled to resolve them, and the
// react-native condition so cdp-core loads its native entry.
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_conditionNames = ['react-native', 'require', 'import'];

module.exports = config;
