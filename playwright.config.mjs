import { defineConfig, devices } from '@playwright/test';

const url = process.env.BASE_URL || 'http://127.0.0.1:4173/';
export default defineConfig({
  testDir: 'e2e',
  timeout: 20000,
  workers: 4,
  fullyParallel: true,
  use: { baseURL: url, channel: 'chrome', locale: 'id-ID', permissions: ['clipboard-read', 'clipboard-write'] },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome', locale: 'id-ID' } },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: 'npm start', url, reuseExistingServer: true },
});
