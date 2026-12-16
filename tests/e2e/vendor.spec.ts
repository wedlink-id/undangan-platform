import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 15 — vendor/reseller dasar (docs/17).
 * Peran `reseller` = vendor. Diuji: akses peran, ringkasan, harga jual, profil,
 * pembuatan klien + undangan untuk klien, "Presented by" di undangan publik,
 * etalase /v/{slug}, pendaftaran vendor, dan klien tidak melihat pembayaran.
 */

const RESELLER = { email: 'reseller@undangan.test', password: 'Rahasia123!' };
const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const INVITATION_ID = '55555555-5555-4555-8555-555555555555';

async function login(page: Page, user: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function loginVendor(page: Page) {
  await login(page, RESELLER);
  await page.goto('/mitra');
  await expect(page.getByTestId('vendor-nav')).toBeVisible();
}

test.describe('Akses area vendor', () => {
  test('tamu diarahkan ke login', async ({ page }) => {
    await page.goto('/mitra');
    await expect(page).toHaveURL(/\/login\?next=%2Fmitra/);
  });

  test('klien tidak bisa membuka area vendor', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto('/mitra');
    await expect(page).toHaveURL(/\/configuration$/);
    await expect(page.getByTestId('vendor-nav')).toHaveCount(0);
  });

  test('vendor melihat ringkasan dengan data nyata', async ({ page }) => {
    await loginVendor(page);
    for (const slug of ['harga', 'profil']) {
      await expect(page.getByTestId(`vendor-nav-${slug}`)).toBeVisible();
    }
    await expect(page.getByTestId('vendor-stats')).toBeVisible();
    await expect(page.getByTestId('vendor-level-stat')).toContainText(
      /Bronze|Silver|Gold|Platinum/,
    );
    await expect(page.getByTestId('vendor-price-summary')).toContainText('Basic');
  });
});

test.describe('Harga jual vendor', () => {
  test('menolak harga di bawah modal platform', async ({ page }) => {
    await loginVendor(page);
    await page.goto('/mitra/harga');
    await page.getByTestId('vendor-price-input-premium').fill('1000');
    await page.getByTestId('vendor-price-save-premium').click();
    await expect(page.getByTestId('vendor-price-status')).toContainText('modal');
  });

  test('harga jual di atas modal tersimpan', async ({ page }) => {
    await loginVendor(page);
    await page.goto('/mitra/harga');
    await page.getByTestId('vendor-price-input-premium').fill('175000');
    await page.getByTestId('vendor-price-save-premium').click();
    await expect(page.getByTestId('vendor-price-status')).toContainText('diperbarui');
    await page.reload();
    await expect(page.getByTestId('vendor-price-input-premium')).toHaveValue('175000');
  });
});

test.describe('Profil usaha vendor', () => {
  test('nama usaha, WhatsApp, dan Instagram tersimpan', async ({ page }) => {
    await loginVendor(page);
    await page.goto('/mitra/profil');
    await page.getByTestId('vendor-name').fill('Nusantara Wedding Co');
    await page.getByTestId('vendor-whatsapp').fill('6281234567890');
    await page.getByTestId('vendor-instagram').fill('@nusantara.wedding');
    await page.getByTestId('vendor-save').click();
    await expect(page.getByTestId('vendor-status')).toContainText('tersimpan');

    await page.reload();
    await expect(page.getByTestId('vendor-name')).toHaveValue('Nusantara Wedding Co');
    await expect(page.getByTestId('vendor-whatsapp')).toHaveValue('6281234567890');
  });
});

test.describe('Klien & undangan oleh vendor', () => {
  test('vendor membuat akun klien dan melihat kata sandi sementara', async ({ page }) => {
    await loginVendor(page);
    const email = `klien-${Date.now().toString(36)}@undangan.test`;
    await page.getByTestId('client-name').fill('Klien Percobaan');
    await page.getByTestId('client-email').fill(email);
    await page.getByTestId('client-create').click();
    await expect(page.getByTestId('client-result')).toContainText('dibuat');
    await expect(page.getByTestId('client-temp-password')).toContainText('Kata sandi sementara');
  });

  test('vendor membuat undangan untuk klien, muncul penanda klien', async ({ page }) => {
    await loginVendor(page);
    const clientHref = await page.getByTestId('vendor-client-row').first().getAttribute('href');
    expect(clientHref).toBeTruthy();

    await page.goto(clientHref as string);
    await expect(page.getByTestId('client-invitations')).toBeVisible();
    await page.getByTestId('client-new-invitation').click();
    await expect(page.getByTestId('owner-banner')).toContainText('Untuk klien');
    await expect(page.getByLabel('Mempelai wanita')).toBeVisible();
  });

  test('undangan publik menampilkan "Presented by" vendor', async ({ page }) => {
    await page.goto('/laras-bima');
    await expect(page.getByTestId('presented-by')).toContainText('Presented by');
    await expect(page.getByTestId('presented-by')).toContainText('Nusantara Wedding');
  });

  test('klien tidak melihat halaman pembayaran undangan buatan vendor', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto(`/configuration/${INVITATION_ID}/activate`);
    await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]+\?menu=dashboard/);
  });
});

test.describe('Etalase vendor publik', () => {
  test('halaman /v/{slug} menampilkan usaha dan tema', async ({ page }) => {
    await page.goto('/v/nusantara-wedding');
    await expect(page.getByTestId('vendor-storefront-name')).toContainText('Nusantara');
    await expect(page.getByTestId('vendor-storefront-wa')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Lihat tema' }).first()).toBeVisible();
  });

  test('slug tidak dikenal menghasilkan 404', async ({ page }) => {
    const response = await page.goto('/v/vendor-tidak-ada');
    expect(response?.status()).toBe(404);
  });

  test('etalase tidak diindeks halaman undangan pribadi', async ({ page }) => {
    const response = await page.goto('/laras-bima');
    const html = (await response?.text()) ?? '';
    expect(html).toContain('noindex');
  });
});

test.describe('Pendaftaran vendor', () => {
  test('formulir ?as=vendor menampilkan nama usaha dan slug', async ({ page }) => {
    await page.goto('/register?as=vendor');
    await expect(page.getByLabel('Nama usaha')).toBeVisible();
    await expect(page.getByLabel('Slug portofolio')).toBeVisible();
  });

  test('slug usaha yang sudah dipakai ditolak', async ({ page }) => {
    await page.goto('/register?as=vendor');
    await page.getByLabel('Nama lengkap').fill('Vendor Uji');
    await page.getByLabel('Nama usaha').fill('Vendor Uji');
    await page.getByLabel('Slug portofolio').fill('nusantara-wedding');
    await page
      .getByLabel('Email', { exact: true })
      .fill(`vendor-${Date.now().toString(36)}@undangan.test`);
    await page.getByLabel('Kata sandi', { exact: true }).fill('Rahasia123!');
    await page.getByLabel('Ulangi kata sandi').fill('Rahasia123!');
    await page.getByRole('button', { name: /Daftar/ }).click();
    await expect(page.getByText('Slug sudah dipakai.')).toBeVisible();
  });

  test('vendor baru langsung masuk area vendor', async ({ page }) => {
    const stamp = Date.now().toString(36);
    await page.goto('/register?as=vendor');
    await page.getByLabel('Nama lengkap').fill('Vendor Baru');
    await page.getByLabel('Nama usaha').fill('Vendor Baru Wedding');
    await page.getByLabel('Slug portofolio').fill(`vendor-baru-${stamp}`);
    await page.getByLabel('Email', { exact: true }).fill(`vendor-${stamp}@undangan.test`);
    await page.getByLabel('Kata sandi', { exact: true }).fill('Rahasia123!');
    await page.getByLabel('Ulangi kata sandi').fill('Rahasia123!');
    await page.getByRole('button', { name: /Daftar/ }).click();
    await expect(page).toHaveURL(/\/mitra$/);
    await expect(page.getByTestId('vendor-nav')).toBeVisible();
    await expect(page.getByTestId('vendor-level-stat')).toContainText('Bronze');
  });
});
