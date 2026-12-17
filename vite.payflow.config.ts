/**
 * Builds the payflow check's page (scripts/payflow): the Today screen with fixed data, nothing else.
 * `npm run check:payflow` builds it and measures every pump card (scripts/payflowCheck.mjs).
 */
import path from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: path.resolve(__dirname, 'scripts/payflow'),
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
  define: { 'import.meta.env.VITE_BUILD_STAMP': JSON.stringify('payflow') },
  build: { outDir: path.resolve(__dirname, '.payflow-build'), emptyOutDir: true, assetsInlineLimit: 0 },
  logLevel: 'warn',
});
