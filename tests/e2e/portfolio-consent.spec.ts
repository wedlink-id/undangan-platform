import { expect, test } from '@playwright/test';

/**
 * Blok "Dipakai oleh" (docs/21 §1.9) dan izin portofolio.
 * Aturan pemilik (docs/ROADMAP §5.4 no. 4): WAJIB opt-in — tampil hanya bila
 * pemilik mencentang, dan hilang lagi setelah izin dicabut.
 */

async function login(page: import('@playwright/test').Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill('Rahasia123!');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

test.describe('Portofolio "Dipakai oleh" (Fase 25A sisa)', () => {
  test('hanya tema dengan undangan berizin yang menampilkan blok', async ({ page }) => {
    await page.goto('/design/rose-garden');
    const block = page.getByTestId('detail-portfolio');
    await expect(block).toBeVisible();
    await expect(block).toContainText('Dipakai oleh');
    await expect(block).toContainText('Rina');
  });

  test('tema tanpa undangan berizin menyembunyikan seluruh blok', async ({ page }) => {
    await page.goto('/design/starry-night');
    await expect(page.getByTestId('detail-portfolio')).toHaveCount(0);
  });

  test('kartu portofolio tidak memuat data sensitif', async ({ page }) => {
    await page.goto('/design/rose-garden');
    const block = page.getByTestId('detail-portfolio');
    const text = (await block.innerText()).toLowerCase();
    // Tidak ada nomor HP, alamat, atau daftar tamu.
    expect(text).not.toMatch(/08\d{8,}/);
    expect(text).not.toMatch(/daftar tamu/);
  });

  test('klien mencabut izin → undangan hilang dari halaman tema', async ({ page }, testInfo) => {
    // Mengubah state repository mock bersama; cukup satu proyek (pola suite ini).
    test.skip(testInfo.project.name !== 'desktop-chromium', 'mutasi data mock');
    await login(page, 'client2@undangan.test');
    await page.goto(
      '/configuration/66666666-6666-4666-8666-666666666666?menu=settings&form=lainnya',
    );

    const toggle = page.getByTestId('portfolio-consent');
    await expect(toggle).toBeVisible();
    const checkbox = page.getByTestId('portfolio-consent-checkbox');
    // Seed: izin menyala; klien mencabutnya.
    await expect(checkbox).toBeChecked();
    await checkbox.uncheck();
    await page.getByTestId('portfolio-consent-save').click();
    await expect(page.getByTestId('portfolio-consent-message')).toContainText('dicabut');

    await page.goto('/design/rose-garden');
    await expect(page.getByTestId('detail-portfolio')).toHaveCount(0);
  });

  test('undangan baru dari onboarding TIDAK tercentang default', async ({ page }) => {
    // Onboarding membuat undangan baru; izin portofolio harus tetap kosong.
    await page.goto('/design/buat/minimal-mono');
    const form = page.getByTestId('onboarding-form');
    await form.locator('input[name="coupleName"]').fill('Opt In & Default');
    await form.locator('input[name="email"]').fill(`izin-${Date.now()}@example.com`);
    await page.getByTestId('onboarding-submit').click();
    await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}/, { timeout: 20_000 });

    const invitationId = new URL(page.url()).pathname.split('/').pop();
    await page.goto(`/configuration/${invitationId}?menu=settings&form=lainnya`);
    const checkbox = page.getByTestId('portfolio-consent-checkbox');
    await expect(checkbox).toBeVisible();
    expect(await checkbox.isChecked()).toBe(false);
  });
});
