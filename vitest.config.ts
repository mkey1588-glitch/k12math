import { defineConfig } from 'vitest/config';

// Unit tests run in plain Node. `tests/setup.ts` stubs the few browser
// globals (window, localStorage) that the save-state module touches.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
  },
});
