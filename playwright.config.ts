import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against the production build served by `vite preview` on localhost only.
const PORT = 4173;
const gl = process.env.E2E_GPU === '1' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  // every test boots its own page: spread them all over the cores (E2E_WORKERS to override)
  fullyParallel: true,
  workers: process.env.CI ? 1 : Number(process.env.E2E_WORKERS ?? 0) || 4,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: 'retain-on-failure',
    launchOptions: { args: [...gl, '--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } }, testIgnore: /mobile\.spec\.ts/, grepInvert: /@timing/ },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], browserName: 'chromium', viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true },
      testMatch: /mobile\.spec\.ts/,
    },
    // tests that time the CPU run last and alone, once the parallel ones are done
    {
      name: 'timing',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
      testIgnore: /mobile\.spec\.ts/,
      grep: /@timing/,
      dependencies: ['desktop', 'mobile'],
    },
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
