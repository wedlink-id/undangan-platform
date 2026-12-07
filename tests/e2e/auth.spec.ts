import { expect, test } from '@playwright/test';

const CLIENT_EMAIL = 'client@undangan.test';
const ADMIN_EMAIL = 'superadmin@undangan.test';
const PASSWORD = 'Rahasia123!';

async function login(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

test.describe('Auth mock & proteksi route (Fase 1)', () => {
  test('tamu tanpa sesi diarahkan ke /login dengan ?next', async ({ page }) => {
    await page.goto('/configuration');
    await expect(page).toHaveURL(/\/login\?next=%2Fconfiguration$/);
    await expect(page.getByRole('heading', { name: 'Masuk ke dashboard' })).toBeVisible();
  });

  test('kata sandi salah menampilkan pesan error, tidak masuk', async ({ page }) => {
    await login(page, CLIENT_EMAIL, 'kata-sandi-salah');
    await expect(
      page.getByRole('alert').filter({ hasText: 'Email atau kata sandi salah' }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('client masuk dan melihat undangannya sendiri saja', async ({ page }) => {
    await login(page, CLIENT_EMAIL, PASSWORD);
    await expect(page).toHaveURL(/\/configuration$/);

    await expect(page.getByText('/laras-bima')).toBeVisible();
    await expect(page.getByText('/rina-dito')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Undangan saya' })).toBeVisible();
  });

  test('client tidak bisa membuka /admin (dialihkan ke dasbor)', async ({ page }) => {
    await login(page, CLIENT_EMAIL, PASSWORD);
    await expect(page).toHaveURL(/\/configuration$/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/configuration$/);
  });

  test('super admin bisa membuka /admin dan melihat paket', async ({ page }) => {
    await login(page, ADMIN_EMAIL, PASSWORD);
    await expect(page).toHaveURL(/\/configuration$/);

    await page.goto('/admin');
    await expect(page.getByText('Paket & harga (dari database, bukan hardcode)')).toBeVisible();
    await expect(page.getByText('Tanpa batas').first()).toBeVisible();
  });

  test('keluar menghapus sesi', async ({ page }) => {
    await login(page, CLIENT_EMAIL, PASSWORD);
    await expect(page).toHaveURL(/\/configuration$/);

    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/configuration');
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test('registrasi membuat akun client baru dan langsung masuk', async ({ page }) => {
    const email = `tamu-${Date.now()}@undangan.test`;
    await page.goto('/register');
    await page.getByLabel('Nama lengkap', { exact: true }).fill('Tamu Baru');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Kata sandi', { exact: true }).fill(PASSWORD);
    await page.getByLabel('Ulangi kata sandi', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Daftar' }).click();

    await expect(page).toHaveURL(/\/configuration$/);
    await expect(page.getByText('Belum ada undangan')).toBeVisible();
  });
});
