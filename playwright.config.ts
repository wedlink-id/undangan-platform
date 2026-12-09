import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'mobile-390',
      use: {
        ...devices['iPhone 13'],
        // WebKit (default device iPhone) tidak stabil di Windows/CI runner ini;
        // ukuran viewport + UA iOS tetap dipakai, mesinnya Chromium.
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
      },
    },
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        // Build produksi agar tidak ada kompilasi on-demand yang membuat test flaky.
        command: 'pnpm build && pnpm start --port 3000',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          // Batas longgar per-IP (banyak test paralel) tapi ketat per-kode tamu
          // supaya uji spam RSVP deterministik.
          RATE_LIMIT_RSVP: '60',
          RATE_LIMIT_RSVP_CODE: '2',
          RATE_LIMIT_WISH: '60',
          RATE_LIMIT_WISH_CODE: '40',
          // Banyak login paralel dalam satu run; longgarkan batas login.
          RATE_LIMIT_LOGIN: '500',
          RATE_LIMIT_LOGIN_WINDOW: '600',
          RATE_LIMIT_WINDOW: '600',
        },
      },
});
