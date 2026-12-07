import { expect, test, type Page } from '@playwright/test';

const PERSONAL_CODE = 'budi-x5';
const VIP_CODE = 'hendra-x8';

async function openInvitation(page: Page) {
  await page.getByTestId('open-invitation').click({ force: true });
  await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 20_000 });
}

test.describe('Halaman publik /[slug]', () => {
  test('slug valid: undangan umum tanpa nama tamu + metadata OG', async ({ page }) => {
    const response = await page.goto('/laras-bima');
    expect(response?.status()).toBe(200);

    await expect(page.getByTestId('cover')).toContainText('Kepada Yth.');
    await expect(page.getByTestId('cover')).toContainText('Tamu Undangan');
    await expect(page.getByTestId('cover')).not.toContainText('Bapak Budi Santoso');

    await expect(page).toHaveTitle('The Wedding of Laras & Bima');
    const og = page.locator('meta[property="og:image"]');
    await expect(og).toHaveAttribute('content', /\/api\/og\?slug=laras-bima$/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);
  });

  test('slug tidak valid: 404 elegan', async ({ page }) => {
    const response = await page.goto('/undangan-yang-tidak-ada');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Undangan tidak ditemukan' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Kembali ke beranda' })).toBeVisible();
  });

  test('?to=Nama menampilkan sapaan nama tanpa kode tamu', async ({ page }) => {
    await page.goto('/laras-bima?to=Budi%20Sandi');
    await expect(page.getByTestId('cover')).toContainText('Budi Sandi');
    await expect(page.getByTestId('cover')).not.toContainText('Tamu Undangan');

    await openInvitation(page);
    // Tanpa kode tamu, RSVP personal tidak ditampilkan.
    await expect(page.getByTestId('section-rsvp')).toContainText(/link personal/i);
  });

  test('?to tidak membuat halaman error untuk nama sangat panjang', async ({ page }) => {
    const response = await page.goto(`/laras-bima?to=${encodeURIComponent('a'.repeat(200))}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId('cover')).toBeVisible();
  });
});

test.describe('Link personal /[slug]/[guestCode]', () => {
  test('kode valid: nama tamu tampil', async ({ page }) => {
    const response = await page.goto(`/laras-bima/${PERSONAL_CODE}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId('cover')).toContainText('Bapak Budi Santoso');
  });

  test('kode salah: undangan umum tanpa nama (bukan 404)', async ({ page }) => {
    const response = await page.goto('/laras-bima/kode-ngawur');
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId('cover')).toContainText('Tamu Undangan');
  });

  test('grup VIP mendapat override acara (Akad khusus VIP)', async ({ page }) => {
    await page.goto(`/laras-bima/${VIP_CODE}`);
    await openInvitation(page);
    await expect(page.getByTestId('section-events')).toContainText('Akad Nikah (Khusus VIP)');
  });

  test('grup biasa tetap memakai acara utama', async ({ page }) => {
    await page.goto(`/laras-bima/${PERSONAL_CODE}`);
    await openInvitation(page);
    await expect(page.getByTestId('section-events')).toContainText('Akad Nikah');
    await expect(page.getByTestId('section-events')).not.toContainText('Khusus VIP');
  });

  test('tema tidak dikenal jatuh ke minimal-mono', async ({ page }) => {
    await page.goto('/tema-uji');
    await expect(page.getByTestId('theme-root')).toHaveAttribute('data-theme', 'minimal-mono');
  });
});

test.describe('OG image dinamis', () => {
  test('/api/og menghasilkan PNG 1200×630', async ({ request }) => {
    const response = await request.get('/api/og?slug=laras-bima');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('image/png');
    const body = await response.body();
    expect(body.byteLength).toBeGreaterThan(5_000);
  });

  test('/api/og untuk slug tidak dikenal → 404', async ({ request }) => {
    const response = await request.get('/api/og?slug=tidak-ada');
    expect(response.status()).toBe(404);
  });
});

test.describe('Tracking kunjungan', () => {
  test('mencatat sekali per sesi (tidak dobel saat reload)', async ({ page }) => {
    const trackPosts: string[] = [];
    page.on('request', (request) => {
      const body = request.postData() ?? '';
      if (request.method() === 'POST' && body.includes('"slug"')) {
        trackPosts.push(body);
      }
    });

    await page.goto(`/laras-bima/${PERSONAL_CODE}`);
    await expect(page.getByTestId('cover')).toBeVisible();
    await expect.poll(() => trackPosts.length, { timeout: 10_000 }).toBe(1);

    // Reload dalam sesi yang sama: sessionStorage mencegah pencatatan ganda.
    await page.reload();
    await expect(page.getByTestId('cover')).toBeVisible();
    await page.waitForTimeout(2000);
    expect(trackPosts.length).toBe(1);
  });

  test('pemilik undangan tidak dicatat sebagai kunjungan', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill('client@undangan.test');
    await page.getByLabel('Kata sandi', { exact: true }).fill('Rahasia123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/configuration$/);

    const trackPosts: string[] = [];
    page.on('request', (request) => {
      const body = request.postData() ?? '';
      if (request.method() === 'POST' && body.includes('"slug"')) {
        trackPosts.push(body);
      }
    });

    await page.goto('/laras-bima');
    await expect(page.getByTestId('cover')).toBeVisible();
    await page.waitForTimeout(2500);
    expect(trackPosts).toHaveLength(0);
  });
});

test.describe('Frame HP & responsif', () => {
  test('desktop memakai frame HP, mobile layar penuh', async ({ page }, testInfo) => {
    await page.goto('/laras-bima');
    const frame = page.getByTestId('phone-frame');
    await expect(frame).toBeVisible();

    const radius = await frame.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
    if (testInfo.project.name === 'mobile-390') {
      expect(radius === '0px' || radius === '0%').toBe(true);
    } else {
      expect(Number.parseFloat(radius)).toBeGreaterThan(10);
    }
  });

  test('tidak ada overflow horizontal di 360/390/430px', async ({ page }) => {
    await page.goto('/laras-bima');
    await expect(page.getByTestId('theme-root')).toBeVisible();

    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `overflow di ${width}px`).toBeLessThanOrEqual(1);
    }
  });
});
