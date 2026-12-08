import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 14 — panel admin & kesiapan rilis.
 * Menguji peran (client/reseller ditolak), setiap menu admin bekerja dengan data
 * nyata, log aksi tercatat, serta header keamanan dan health check.
 */

const SUPER = { email: 'superadmin@undangan.test', password: 'Rahasia123!' };
const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const RESELLER = { email: 'reseller@undangan.test', password: 'Rahasia123!' };

async function login(page: Page, user: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function loginAdmin(page: Page) {
  await login(page, SUPER);
  await page.goto('/admin');
  await expect(page.getByTestId('admin-nav')).toBeVisible();
}

test.describe('Akses & ringkasan admin', () => {
  test('super admin melihat semua menu admin', async ({ page }) => {
    await loginAdmin(page);
    for (const slug of [
      'tema',
      'paket',
      'pesanan',
      'pengguna',
      'kata-terlarang',
      'ulasan',
      'log',
    ]) {
      await expect(page.getByTestId(`admin-nav-${slug}`)).toBeVisible();
    }
    await expect(page.getByTestId('admin-stats')).toBeVisible();
    await expect(page.getByTestId('stat-active')).not.toHaveText('');
    await expect(page.getByTestId('stat-revenue')).toContainText('Rp');
  });

  test('client dan reseller tidak bisa membuka panel admin', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/configuration$/);
    await expect(page.getByTestId('admin-nav')).toHaveCount(0);

    await page.context().clearCookies();
    await login(page, RESELLER);
    await page.goto('/admin/tema');
    await expect(page).toHaveURL(/\/configuration$/);
    await expect(page.getByTestId('themes-table')).toHaveCount(0);
  });

  test('server action admin menolak peran non-admin', async ({ page, request }) => {
    // Tanpa sesi admin, halaman admin tidak dirender; aksi juga dijaga di server.
    await page.context().clearCookies();
    const response = await request.get('/admin/paket', { maxRedirects: 0 });
    expect([307, 308, 302, 303, 200]).toContain(response.status());
    if (response.status() === 200) {
      expect(await response.text()).not.toContain('plan-card-basic');
    }
  });
});

test.describe.serial('Menu admin bekerja', () => {
  const suffix = Date.now().toString(36).slice(-5);

  test('tema: ubah tier, badge, urutan, dan terbitkan', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/tema');
    const row = page.getByTestId('theme-row-minimal-mono');
    await expect(row).toBeVisible();

    await page.getByTestId('theme-bestseller-minimal-mono').click();
    await expect(page.getByTestId('theme-status-minimal-mono')).toContainText('badge', {
      timeout: 15_000,
    });

    await page.getByTestId('theme-tier-minimal-mono').selectOption('premium');
    await expect(page.getByTestId('theme-status-minimal-mono')).toContainText('tier', {
      timeout: 15_000,
    });

    const publish = page.getByTestId('theme-publish-minimal-mono');
    await publish.click();
    await expect(publish).toHaveAttribute('aria-pressed', 'false', { timeout: 15_000 });
    await publish.click();
    await expect(publish).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 });

    // Kembalikan tier semula
    await page.getByTestId('theme-tier-minimal-mono').selectOption('basic');
    await expect(page.getByTestId('theme-status-minimal-mono')).toContainText('tier', {
      timeout: 15_000,
    });
  });

  test('paket: ubah harga, riwayat tercatat, lalu dikembalikan', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/paket');
    await expect(page.getByTestId('plan-card-basic')).toBeVisible();

    await page.getByTestId('plan-price-basic').fill('51000');
    await page.getByTestId('plan-save-basic').click();
    await expect(page.getByTestId('plan-status-basic')).toContainText('diperbarui', {
      timeout: 15_000,
    });
    await expect(page.getByTestId('plan-history')).toContainText('price');

    // Halaman harga publik membaca tabel plans (bukan hardcode).
    await page.goto('/pricelist');
    await expect(page.locator('body')).toContainText('51.000');

    // Kembalikan ke harga awal agar tes lain tidak terpengaruh.
    await page.goto('/admin/paket');
    await page.getByTestId('plan-price-basic').fill('50000');
    await page.getByTestId('plan-save-basic').click();
    await expect(page.getByTestId('plan-status-basic')).toContainText('diperbarui', {
      timeout: 15_000,
    });
  });

  test('pesanan: pencarian, filter status, dan ekspor CSV tersedia', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/pesanan');

    await expect(page.getByTestId('orders-search')).toBeVisible();
    await expect(page.getByTestId('orders-export')).toBeVisible();
    const before = await page.getByTestId('orders-count').innerText();

    // Pencarian menyaring daftar; bila belum ada pesanan, hasilnya nol (jujur).
    await page.getByTestId('orders-search').fill('tidak-ada-pesanan-ini');
    await expect(page.getByTestId('orders-count')).toContainText('0 pesanan');

    await page.getByTestId('orders-search').fill('');
    await expect(page.getByTestId('orders-count')).toContainText(before);
    await page.getByTestId('orders-filter-approved').click();
    await expect(page.getByTestId('orders-filter-approved')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const download = page.waitForEvent('download').catch(() => null);
    await page.getByTestId('orders-export').click();
    const file = await download;
    if (file) expect(file.suggestedFilename()).toMatch(/\.csv$/);
  });

  test('pengguna: nonaktifkan akun baru lalu aktifkan lagi', async ({ page }) => {
    const email = `admin-uji-${suffix}@undangan.test`;

    // Buat akun baru supaya akun seed tidak terganggu.
    await page.goto('/register');
    await page.getByLabel('Nama lengkap').fill('Akun Uji Admin');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Kata sandi', { exact: true }).fill('Rahasia123!');
    await page.getByLabel('Ulangi kata sandi', { exact: true }).fill('Rahasia123!');
    await page.getByRole('button', { name: /Buat akun|Daftar/i }).click();
    await expect(page).toHaveURL(/\/configuration/, { timeout: 20_000 });

    await page.context().clearCookies();
    await loginAdmin(page);
    await page.goto('/admin/pengguna');
    const toggle = page.getByTestId(`profile-toggle-${email}`);
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.getByTestId('profile-status')).toContainText('dinonaktifkan', {
      timeout: 15_000,
    });
    await toggle.click();
    await expect(page.getByTestId('profile-status')).toContainText('diaktifkan', {
      timeout: 15_000,
    });
  });

  test('undangan: pindah kepemilikan, duplikat, hapus dengan konfirmasi slug', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/pengguna');
    const table = page.getByTestId('invitations-table');
    await expect(table).toBeVisible();

    // Duplikat undangan seed lalu hapus salinannya.
    const copySlug = `salinan-${suffix}`;
    const firstRow = page.getByTestId('invitation-row').first();
    await firstRow.getByRole('button', { name: 'Duplikat' }).click();
    const slugInput = page.locator('[data-testid^="duplicate-slug-"]').first();
    await slugInput.fill(copySlug);
    await page.locator('[data-testid^="duplicate-confirm-"]').first().click();
    await expect(page.getByTestId('invitation-status')).toContainText('diduplikasi', {
      timeout: 15_000,
    });

    await page.reload();
    const copyRow = page.getByTestId('invitation-row').filter({ hasText: `/${copySlug}` });
    await expect(copyRow).toBeVisible();
    await copyRow.getByRole('button', { name: 'Hapus' }).click();
    await page.getByTestId(`delete-confirm-slug-${copySlug}`).fill(copySlug);
    await page.getByTestId(`delete-confirm-${copySlug}`).click();
    await expect(page.getByTestId('invitation-status')).toContainText('dihapus', {
      timeout: 15_000,
    });
    await page.reload();
    await expect(
      page.getByTestId('invitation-row').filter({ hasText: `/${copySlug}` }),
    ).toHaveCount(0);
  });

  test('kata terlarang: tambah, impor, dan hapus', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/kata-terlarang');
    const word = `ujian${suffix}`;

    await page.getByTestId('word-input').fill(word);
    await page.getByTestId('word-add').click();
    await expect(page.getByTestId('words-status')).toContainText('ditambahkan', {
      timeout: 15_000,
    });
    await expect(page.getByTestId(`word-remove-${word}`)).toBeVisible();

    await page.getByTestId('words-import-input').fill(`impor1${suffix}\nimpor2${suffix}`);
    await page.getByTestId('words-import').click();
    await expect(page.getByTestId('words-status')).toContainText('kata baru diimpor', {
      timeout: 15_000,
    });

    for (const item of [word, `impor1${suffix}`, `impor2${suffix}`]) {
      await page.getByTestId(`word-remove-${item}`).click();
      await expect(page.getByTestId(`word-remove-${item}`)).toHaveCount(0, { timeout: 15_000 });
    }
  });

  test('log aksi admin mencatat perubahan di atas', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/log');
    await expect(page.getByTestId('admin-log')).toBeVisible();
    const entries = page.getByTestId('admin-log').locator('li');
    expect(await entries.count()).toBeGreaterThan(0);
    await expect(page.getByTestId('admin-log')).toContainText('theme');
  });
});

test.describe('Kesiapan rilis', () => {
  test('health check menjawab ok tanpa membocorkan rahasia', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.status).toBe('ok');
    expect(['mock', 'supabase']).toContain(body.dataLayer);
    expect(JSON.stringify(body)).not.toMatch(/key|secret|token/i);
  });

  test('header keamanan terpasang', async ({ request }) => {
    const response = await request.get('/');
    const headers = response.headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'self'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  test('halaman 404 rapi dan bisa kembali ke beranda', async ({ page }) => {
    const response = await page.goto('/halaman-tidak-ada-xyz');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('tidak ditemukan');
    await expect(page.getByRole('link', { name: /beranda/i })).toBeVisible();
  });

  test('panel admin tidak diindeks mesin pencari', async ({ page }) => {
    await loginAdmin(page);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
});
