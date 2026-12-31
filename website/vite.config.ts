import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { appCode } from './vite/appCode.ts';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [appCode(), react(), tailwindcss()],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}', __DEV__: 'false', global: 'window' },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.mjs', '.json'],
    dedupe: ['react', 'react-dom', 'react-native-svg'],
  },
  build: { copyPublicDir: !isSsrBuild },
}));
