import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

// The tests run against the production build served by `npm run preview`, never the dev server.
// No retries: a test that only passes on a second try is a failing test.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 90_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: 'npm run build && npm run preview',
    url: `http://localhost:${PORT}`,
    // Never reuse a server that is already running: it could be serving an older build.
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 }, hasTouch: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    // Opt in with E2E_WEBKIT=1 (needs `npx playwright install webkit`). The default run and CI stay Chromium only.
    ...(process.env.E2E_WEBKIT
      ? [
          { name: 'webkit-iphone', use: { ...devices['iPhone 13'] } },
          { name: 'webkit-mac', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } } },
        ]
      : []),
  ],
});
