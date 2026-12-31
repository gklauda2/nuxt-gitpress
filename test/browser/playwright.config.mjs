import { defineConfig, devices } from '@playwright/test'

// The administration in a real browser. It has to be built before
// (`npm run build:admin`); every worker starts it on its own, with a GitHub
// of its own (fixtures.mjs).
export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  outputDir: '../../node_modules/.cache/browser-test',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  // A test that only passes at the second attempt is to be looked at, not hidden.
  retries: 0,
  // A runner of the CI is several times slower than a desk.
  timeout: process.env.CI ? 90_000 : 30_000,
  expect: { timeout: process.env.CI ? 25_000 : 10_000 },
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    screenshot: 'only-on-failure'
  }
})
