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
        // Port dibebaskan dulu (lihat scripts/free-port.mjs): `next start` yang
        // tertinggal dari run sebelumnya membuat test mengukur build basi.
        // Build produksi agar tidak ada kompilasi on-demand yang membuat test flaky.
        command: `node scripts/free-port.mjs ${PORT} && pnpm build && pnpm start --port ${PORT}`,
        url: baseURL,
        // Jangan pernah memakai ulang server lama: build harus dari kode terbaru.
        // Set E2E_REUSE_SERVER=1 bila memang ingin mengulang di server yang sama.
        reuseExistingServer: process.env.E2E_REUSE_SERVER === '1',
        // Build produksi di mesin ini butuh ~2 menit; 120 dtk terlalu ketat.
        timeout: 300_000,
        env: {
          // Batas longgar per-IP: semua test paralel datang dari 127.0.0.1, jadi
          // penjaga per-IP tidak boleh ikut menembak. Uji spam memakai batas
          // per-kode tamu (RATE_LIMIT_RSVP_CODE) yang ketat dan deterministik:
          // 4 memberi ruang untuk proyek mobile + desktop memakai kode fixture
          // yang sama, sedangkan uji spam mengirim jauh lebih dari 4.
          RATE_LIMIT_RSVP: '500',
          RATE_LIMIT_RSVP_CODE: '4',
          RATE_LIMIT_WISH: '60',
          RATE_LIMIT_WISH_CODE: '40',
          // Banyak login paralel dalam satu run; longgarkan batas login.
          RATE_LIMIT_LOGIN: '500',
          RATE_LIMIT_LOGIN_WINDOW: '600',
          RATE_LIMIT_WINDOW: '600',
          // Build produksi (`next start`) mewajibkan AUTH_SECRET untuk menandatangani
          // cookie sesi mock. Nilai khusus test ini bukan rahasia nyata; tanpa ini
          // alur onboarding gagal di server e2e. `.env.local` tidak dipakai di CI.
          AUTH_SECRET: 'e2e-only-test-signing-secret-000000000000',
          // Domain kustom diuji dengan adapter mock (tanpa kredensial Vercel) dan
          // header x-forwarded-host dipercaya dari localhost untuk menguji middleware.
          DOMAIN_PROVIDER: 'mock',
          ALLOW_FORWARDED_HOST: '1',
          NEXT_PUBLIC_APP_URL: 'https://undangan.test',
          // Batas signup longgar: satu run memakai banyak pendaftaran dari 127.0.0.1.
          RATE_LIMIT_SIGNUP: '500',
          RATE_LIMIT_SIGNUP_WINDOW: '600',
          RATE_LIMIT_SIGNUP_EMAIL: '500',
          // Uji ulasan mengirim beberapa ulasan dari IP yang sama (127.0.0.1).
          RATE_LIMIT_REVIEW: '200',
        },
      },
});
