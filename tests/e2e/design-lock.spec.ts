import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const RESELLER = { email: 'reseller@undangan.test', password: 'Rahasia123!' };
/** Undangan seed milik client@undangan.test yang dibuat vendor (laras-bima). */
const LARAS_ID = '55555555-5555-4555-8555-555555555555';

async function login(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function clearCookies(page: Page) {
  await page.context().clearCookies();
}

async function setDesignLock(page: Page, allow: boolean) {
  await page.goto('/mitra/profil');
  const checkbox = page.getByTestId('vendor-allow-design');
  await expect(checkbox).toBeVisible();
  if ((await checkbox.isChecked()) !== allow) await checkbox.setChecked(allow);
  await page.getByTestId('vendor-save').click();
  await expect(page.getByTestId('vendor-status')).toContainText('tersimpan', { timeout: 20_000 });
}

test.describe.serial('Kunci desain oleh vendor (Fase 16)', () => {
  test('vendor mematikan izin desain → klien melihat penjelasan & kontrol dinonaktifkan', async ({
    page,
  }) => {
    await login(page, RESELLER.email, RESELLER.password);
    await setDesignLock(page, false);
    await clearCookies(page);

    await login(page, CLIENT.email, CLIENT.password);
    await page.goto(`/configuration/${LARAS_ID}?menu=appearance&form=design`);
    await expect(page.getByTestId('design-locked')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('design-locked')).toContainText('dikunci oleh vendor');

    // Panel desain dikunci (inert) → kontrol di dalamnya tidak bisa dipakai.
    await page.getByTestId('appearance-tab-tema').click();
    await expect(page.getByTestId('appearance-locked-area')).toHaveAttribute('inert', '');
  });

  test('izin desain dinyalakan lagi → klien bisa mengubah tema', async ({ page }) => {
    await clearCookies(page);
    await login(page, RESELLER.email, RESELLER.password);
    await setDesignLock(page, true);
    await clearCookies(page);

    await login(page, CLIENT.email, CLIENT.password);
    await page.goto(`/configuration/${LARAS_ID}?menu=appearance&form=design`);
    await expect(page.getByTestId('design-locked')).toHaveCount(0);
    await expect(page.getByTestId('appearance-locked-area')).not.toHaveAttribute('inert', '');
  });
});
