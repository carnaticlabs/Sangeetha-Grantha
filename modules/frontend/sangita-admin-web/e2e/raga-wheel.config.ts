import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'raga-wheel.spec.ts',
  workers: 1,
  use: {
    baseURL: process.env.FRONTEND_URL || 'http://localhost:5001',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    screenshot: 'only-on-failure',
    viewport: { width: 1600, height: 1100 },
  },
});
