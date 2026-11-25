import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: './',
  // `--mode e2e` (the Playwright suite's own dev server) turns hot reload off,
  // so saving a file during a test run cannot reload the page under test.
  server: { port: 5199, strictPort: true, hmr: mode !== 'e2e' },
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
}));
