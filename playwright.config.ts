import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1365, height: 900 } } },
    {
      name: 'touch',
      // The desktop project runs the complete suite. Re-run only viewport and
      // input cases that gain coverage from mobile/touch emulation.
      grep: /phone mode control stays visible|all worlds fill the viewport|native fullscreen, legacy iOS|native touch taps cancel|shared custom controls support pointer|native touch produces exactly one response/,
      use: {
        browserName: 'chromium',
        viewport: { width: 360, height: 640 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command: 'pnpm run preview',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
})
