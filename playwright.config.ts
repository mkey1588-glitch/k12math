/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests (`npm run e2e`). They drive the real UI in Chromium against
 * the dev server, because only dev builds expose the live problem
 * (`window.__axiomProblem`) that the tests read to answer questions.
 * Every spec runs at phone, tablet and desktop sizes.
 *
 * The suite starts its own dev server on port 5299 (`E2E_PORT` to change it)
 * with hot reload off, so a running `npm run dev` on 5199 is left alone and
 * editing files during a run cannot reload a page mid-test.
 */
const PORT = Number(process.env.E2E_PORT ?? 5299);
/**
 * GitHub's CI runners draw the WebGL scenes in software about 2.5 times slower
 * than a laptop (up to 5 times in the longest specs), so on CI every timeout
 * is 2.5 times longer instead of failing tests that are only slow there.
 */
const slow = process.env.CI ? 2.5 : 1;
const chrome = devices['Desktop Chrome'];

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000 * slow,
  expect: { timeout: 15_000 * slow },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    actionTimeout: 30_000 * slow,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // The galaxy and bosses are WebGL; headless Chromium renders them in software.
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--mute-audio'] },
  },
  projects: [
    { name: 'phone', use: { ...chrome, viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { name: 'tablet', use: { ...chrome, viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'desktop', use: { ...chrome, viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --mode e2e`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
