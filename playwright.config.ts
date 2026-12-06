import { defineConfig, devices } from '@playwright/test';

const PORT = 3320;
const BASE_URL = 'http://127.0.0.1:3320';
const live = process.env.TEST_ADMIN_LIVE === '1';
if (live) {
  process.loadEnvFile('.env.test');
  const backend = new URL(process.env.TEST_ADMIN_API_BASE_URL || 'invalid');
  if (
    !['localhost', '127.0.0.1'].includes(backend.hostname) ||
    !['http:', 'https:'].includes(backend.protocol)
  ) {
    throw new Error('Use a loopback backend connected to an isolated dev database.');
  }
  for (const key of ['TEST_ADMIN_EMAIL', 'TEST_ADMIN_PASSWORD', 'TEST_ADMIN_TOTP_SECRET']) {
    if (!process.env[key]) throw new Error('Missing ' + key + ' in .env.test.');
  }
}

export default defineConfig({
  testDir: './e2e',
  testMatch: live ? '**/live-admin.spec.ts' : '**/*.spec.ts',
  testIgnore: live ? [] : ['**/live-admin.spec.ts'],
  timeout: 60 * 1000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: live ? 'off' : 'on-first-retry',
    screenshot: live ? 'off' : 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    ...(!live
      ? [
          {
            command: 'node e2e/mfa-backend.mjs',
            url: 'http://127.0.0.1:3319/health',
            reuseExistingServer: false,
          },
        ]
      : []),
    {
      command: 'npm run start',
      url: BASE_URL + '/api/health',
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        PORT: String(PORT),
        HOSTNAME: '127.0.0.1',
        JWT_ACCESS_SECRET: live ? process.env.JWT_ACCESS_SECRET || '' : '',
        INTERNAL_API_BASE_URL: live
          ? process.env.TEST_ADMIN_API_BASE_URL!
          : 'http://127.0.0.1:3319/v1',
      },
    },
  ],
});
