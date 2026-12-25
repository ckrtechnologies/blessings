import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const r = (p) => path.resolve(__dirname, p);

export default defineConfig({
  base: '/admin/',
  server: {
    port: 5177,
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': r('src/shared'),
      '@theme': r('src/theme'),
      '@validation': r('src/validation'),
    },
  },
});
