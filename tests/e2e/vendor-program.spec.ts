import { expect, test, type Page } from '@playwright/test';

const VENDOR = { email: 'reseller@undangan.test', password: 'Rahasia123!' };
const ADMIN = { email: 'superadmin@undangan.test', password: 'Rahasia123!' };

async function login(page: Page, user: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe.serial('Program vendor (Fase 19)', () => {
  test('/mitra menampilkan level, poin, dan kuota dari konfigurasi', async ({ page }) => {
    await login(page, VENDOR);
    await page.goto('/mitra');

    await expect(page.getByTestId('vendor-program')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('vendor-points-balance')).toContainText('Rp');
    await expect(page.getByTestId('vendor-program').getByTestId('vendor-level')).toContainText(
      /Bronze|Silver|Gold|Platinum/,
    );
    await expect(page.getByTestId('vendor-quota-total')).toContainText('0');
  });

  test('admin mengubah diskon level dan perubahan terbaca di halaman /vendor', async ({ page }) => {
    await login(page, ADMIN);
    await page.goto('/admin/program-vendor');
    await expect(page.getByTestId('admin-levels')).toBeVisible({ timeout: 20_000 });

    const discount = page.getByLabel('Diskon persen 1');
    await discount.fill('9');
    await page.getByTestId('admin-save-levels').click();
    await expect(page.getByTestId('admin-program-message')).toContainText('disimpan', {
      timeout: 20_000,
    });

    await page.goto('/vendor');
    await expect(page.locator('table').first()).toContainText('9%');
  });

  test('admin mengoreksi poin dengan alasan dan tercatat di log aksi', async ({ page }) => {
    await login(page, ADMIN);
    await page.goto('/admin/program-vendor');
    await expect(page.getByTestId('admin-vendor-list')).toBeVisible({ timeout: 20_000 });

    const pointsInput = page.getByLabel(/Koreksi poin/).first();
    await pointsInput.fill('1250');
    await page
      .getByLabel(/Alasan koreksi/)
      .first()
      .fill('Bonus uji coba program');
    await page.locator('[data-testid^="save-points-"]').first().click();
    await expect(page.getByText('Poin dikoreksi dan tercatat')).toBeVisible({
      timeout: 20_000,
    });

    await page.context().clearCookies();
    await login(page, VENDOR);
    await page.goto('/mitra');
    await expect(page.getByTestId('vendor-points-history')).toContainText('Koreksi admin', {
      timeout: 20_000,
    });
  });

  test('klien tidak melihat harga modal atau menu vendor', async ({ page }) => {
    await login(page, { email: 'client@undangan.test', password: 'Rahasia123!' });
    await page.goto('/mitra');
    // Klien diarahkan keluar dari area vendor.
    await expect(page).not.toHaveURL(/\/mitra$/);
    await expect(page.getByTestId('vendor-program')).toHaveCount(0);
  });
});
