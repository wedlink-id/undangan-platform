import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const CLIENT_B = { email: 'client2@undangan.test', password: 'Rahasia123!' };
/** Undangan seed milik client@undangan.test: aktif, premium, punya tamu berkode. */
const LARAS_ID = '55555555-5555-4555-8555-555555555555';
const SLUG = 'laras-bima';
const GUEST_CODE = 'budi-x5';

async function login(page: Page, credentials: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(credentials.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function setPrivate(page: Page, enable: boolean) {
  await page.goto(`/configuration/${LARAS_ID}?menu=guests&form=private`);
  await expect(page.getByTestId('private-settings')).toBeVisible({ timeout: 30_000 });
  const stateText = await page.getByTestId('private-state').innerText();
  const isPrivate = stateText.includes('Privat');
  if (isPrivate !== enable) {
    await page.getByTestId('private-toggle').click();
    await expect(page.getByTestId('private-state')).toContainText(enable ? 'Privat' : 'Publik', {
      timeout: 20_000,
    });
  }
}

test.describe.serial('Tamu private (Fase 16)', () => {
  test('tanpa kode & kode salah → halaman netral; kode valid → undangan personal', async ({
    browser,
    page,
  }) => {
    await login(page, CLIENT);
    await setPrivate(page, true);

    // Konteks baru = anonim (tanpa sesi pemilik).
    const anon = await browser.newContext();
    const visitor = await anon.newPage();

    await visitor.goto(`/${SLUG}`);
    await expect(visitor.getByTestId('private-notice')).toBeVisible({ timeout: 30_000 });
    // Isi undangan tidak boleh bocor di halaman netral (acara & nama lengkap).
    await expect(visitor.getByText('Akad Nikah')).toHaveCount(0);
    await expect(visitor.getByText('Laras Ayu')).toHaveCount(0);

    await visitor.goto(`/${SLUG}/kode-ngawur`);
    await expect(visitor.getByTestId('private-notice')).toBeVisible();
    await expect(visitor.getByText('Akad Nikah')).toHaveCount(0);

    // Kode tamu valid membuka undangan personal.
    await visitor.goto(`/${SLUG}/${GUEST_CODE}`);
    await expect(visitor.getByTestId('private-notice')).toHaveCount(0);
    await expect(visitor.getByText(/Budi Santoso/).first()).toBeVisible({ timeout: 30_000 });

    await anon.close();
  });

  test('klien lain tidak bisa membuka dasbor maupun pengaturan privat', async ({ page }) => {
    await login(page, CLIENT_B);
    const response = await page.goto(`/configuration/${LARAS_ID}?menu=guests&form=private`);
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('private-settings')).toHaveCount(0);
  });

  test('privasi dimatikan lagi → undangan terbuka tanpa kode', async ({ browser, page }) => {
    await login(page, CLIENT);
    await setPrivate(page, false);

    const anon = await browser.newContext();
    const visitor = await anon.newPage();
    await visitor.goto(`/${SLUG}`);
    await expect(visitor.getByTestId('private-notice')).toHaveCount(0);
    // Sampul undangan tampil lagi (tombol buka undangan dari tema).
    await expect(visitor.getByRole('button', { name: /BUKA UNDANGAN/i })).toBeVisible({
      timeout: 30_000,
    });
    await anon.close();
  });
});
