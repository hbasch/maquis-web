// Un seul index.html autonome, qui marche aussi depuis le disque (worker inline, rien à télécharger).
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(root, 'src'),
  base: './',
  plugins: [viteSingleFile()],
  worker: { format: 'iife' },
  logLevel: 'warn',
  build: {
    target: 'esnext',
    outDir: process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(root, 'dist'),
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 8000,
    modulePreload: false,
  },
});
