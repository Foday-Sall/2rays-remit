import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/admin/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@icons': fileURLToPath(new URL('../../src/icons', import.meta.url)), '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/admin/api': 'http://localhost:3000', '/api': 'http://localhost:3000' } },
});
