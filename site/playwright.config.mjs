import { defineConfig } from '@playwright/test';
import { normalizeBase } from './scripts/base.mjs';

const host = '127.0.0.1';
const port = 4323;
const docsBase = normalizeBase(process.env.DOCS_BASE);
const baseURL = `http://${host}:${port}${docsBase}`;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './e2e',
  // Avoid Bun's repository-wide *.spec and *.test discovery.
  testMatch: '**/*.e2e.mjs',
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL,
    browserName: 'chromium',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },
  webServer: {
    // Test the same built artifact that will be uploaded to Pages.
    command: `npm run preview -- --host ${host} --port ${port} --ignore-lock`,
    url: baseURL,
    env: { DOCS_BASE: docsBase, ASTRO_TELEMETRY_DISABLED: '1' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
