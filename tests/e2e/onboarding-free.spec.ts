import { expect, test } from '@playwright/test';

/**
 * Onboarding tanpa kata sandi (Fase 25B, docs/21 §3).
 * Alur yang dijaga: CTA halaman detail → form tanpa kata sandi → dasbor dengan
 * tema terpilih. Juga memastikan `?theme=` tidak hilang saat harus login dulu.
 */

test.describe('Onboarding tanpa kata sandi (Fase 25B)', () => {
  test('CTA detail tema membawa ke form onboarding tanpa field kata sandi', async ({ page }) => {
    await page.goto('/design/rose-garden');
    await page.getByTestId('detail-create').click();

    await expect(page).toHaveURL(/\/design\/buat\/rose-garden/);
    await expect(page.getByTestId('onboarding-form')).toBeVisible();
    await expect(page.getByTestId('onboarding-theme-name')).toContainText('Rose Garden');
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test('nama + email membuat undangan trial lalu masuk dasbor dengan tema terpilih', async ({
    page,
  }) => {
    await page.goto('/design/buat/minimal-mono');
    const form = page.getByTestId('onboarding-form');
    await form.locator('input[name="coupleName"]').fill('Uji Coba & Pasangan');
    await form.locator('input[name="email"]').fill(`uji-${Date.now()}@example.com`);
    await page.getByTestId('onboarding-submit').click();

    await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}/, { timeout: 20_000 });
    // Nama dari form dipakai sebagai judul undangan.
    await expect(page.getByText('Uji Coba & Pasangan').first()).toBeVisible();
    // Tema yang dipilih ikut terbawa: buka menu Tampilan lewat URL (navigasi
    // sidebar berbeda di mobile, jadi jangan bergantung pada label tautan).
    const invitationId = new URL(page.url()).pathname.split('/').pop();
    await page.goto(`/configuration/${invitationId}?menu=appearance`);
    await expect(page.getByTestId('theme-grid')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('theme-grid')).toContainText('Minimal Mono');
  });

  test('email yang sudah terdaftar tidak memberi sesi (pesan netral)', async ({ page }) => {
    await page.goto('/design/buat/rose-garden');
    const form = page.getByTestId('onboarding-form');
    await form.locator('input[name="coupleName"]').fill('Laras & Bima');
    await form.locator('input[name="email"]').fill('client@undangan.test');
    await page.getByTestId('onboarding-submit').click();

    await expect(page.getByTestId('onboarding-sent')).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/design\/buat\/rose-garden/);
  });

  test('validasi menolak nama terlalu pendek dan email rusak', async ({ page }) => {
    await page.goto('/design/buat/rose-garden');
    const form = page.getByTestId('onboarding-form');
    await form.locator('input[name="coupleName"]').fill('L');
    await form.locator('input[name="email"]').fill('bukan-email');
    await page.getByTestId('onboarding-submit').click();

    await expect(page.getByTestId('onboarding-error')).toBeVisible();
    await expect(page).toHaveURL(/\/design\/buat\/rose-garden/);
  });

  test('alur /configuration/new?theme= tetap membawa tema lewat login', async ({ page }) => {
    await page.goto('/configuration/new?theme=rose-garden');
    await expect(page).toHaveURL(/\/login\?next=/);
    expect(decodeURIComponent(page.url())).toContain('/configuration/new?theme=rose-garden');
  });
});
