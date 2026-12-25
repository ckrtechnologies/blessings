import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const r = (p) => path.resolve(__dirname, p);

export default defineConfig({
  base: '/frontdesk/',
  server: {
    port: 5175,
    strictPort: true,
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': r('src/shared'),
      '@brand': r('src/brand'),
    },
  },
});
