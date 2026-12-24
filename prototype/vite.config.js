import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';

const r = (p) => path.resolve(__dirname, p);

// Production: base '/prototype/' on the client server. Artifact preview: single-file build (SINGLE=1).
export default defineConfig(({ mode }) => ({
  base: process.env.SINGLE ? './' : '/prototype/',
  server: {
    proxy: {
      '/yt-api': {
        target: 'http://localhost:4010',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/yt-api/, '/api'),
      },
    },
  },
  plugins: [react(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  resolve: {
    alias: {
      '@shared': r('shared'),
      '@workbench': r('workbench'),
      '@parent': r('parent-app'),
      '@teacher': r('teacher-app'),
      '@admin': r('admin-panel'),
      '@brand': r('brand'),
    },
  },
}));
