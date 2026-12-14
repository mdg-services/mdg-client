/**
 * Builds the layout check's page (scripts/layout): the Today screen with fixed data, nothing else.
 * `npm run check:layout` builds it and measures every pump card (scripts/layoutCheck.mjs).
 */
import path from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: path.resolve(__dirname, 'scripts/layout'),
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@dk/shared/schemas': path.resolve(__dirname, './shared/src/schemas/index.ts'),
      '@dk/shared/types': path.resolve(__dirname, './shared/src/types/index.ts'),
      '@dk/shared': path.resolve(__dirname, './shared/src/index.ts'),
    },
  },
  define: { 'import.meta.env.VITE_BUILD_STAMP': JSON.stringify('layout') },
  build: { outDir: path.resolve(__dirname, '.layout-check'), emptyOutDir: true, assetsInlineLimit: 0 },
  logLevel: 'warn',
});
