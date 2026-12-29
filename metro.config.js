// Learn more https://docs.expo.io/guides/customizing-metro
const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// The web app's own files live in web/. On the web only, web/x.js takes the place of src/x.js.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const found = context.resolveRequest(context, moduleName, platform);
  if (platform !== 'web' || found.type !== 'sourceFile') return found;
  const inSrc = path.relative(path.join(__dirname, 'src'), found.filePath);
  const web = path.join(__dirname, 'web', inSrc);
  return !inSrc.startsWith('..') && !path.isAbsolute(inSrc) && fs.existsSync(web) ? { type: 'sourceFile', filePath: web } : found;
};

module.exports = config;
