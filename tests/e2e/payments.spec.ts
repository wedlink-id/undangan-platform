import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const CLIENT_B = { email: 'client2@undangan.test', password: 'Rahasia123!' };
const ADMIN = { email: 'superadmin@undangan.test', password: 'Rahasia123!' };

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/wD/6XwAAAAASUVORK5CYII=',
  'base64',
);

async function login(page: Page, user: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function createInvitation(page: Page, theme: string, slug: string): Promise<string> {
  await page.goto('/configuration/new');
  await page.getByTestId(`theme-option-${theme}`).click();
  await page.getByPlaceholder('Laras').fill('Sinta');
  await page.getByPlaceholder('Bima').fill('Rama');
  await page.getByTestId('slug-input').fill(slug);
  await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
  await page.getByTestId('submit-invitation').click();
  await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
  return new URL(page.url()).pathname.split('/').pop() ?? '';
}

test.describe.serial('Aktivasi & pembayaran manual', () => {
  const suffix = Date.now().toString(36).slice(-6);
  const slug = `bayar-${suffix}`;
  let invitationId = '';

  test('aktivasi: buat order, unggah bukti, admin setujui', async ({ page }) => {
    await login(page, CLIENT);
    invitationId = await createInvitation(page, 'minimal-mono', slug);

    // Tombol "Aktifkan" di banner status mengarah ke halaman aktivasi.
    await page.getByTestId('activate-invitation').click();
    await expect(page).toHaveURL(new RegExp(`/configuration/${invitationId}/activate$`));

    // Tidak boleh ada scroll horizontal di 390px (docs/10 bagian B).
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    // Paket premium terpilih otomatis (naik dari basic) dan total dihitung server.
    await expect(page.getByTestId('plan-option-premium')).toBeVisible();
    await page.getByTestId('create-order').click();
    await expect(page.getByTestId('open-order')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('open-order-amount')).toContainText('115.500');

    await page.getByTestId('proof-file').setInputFiles({
      name: 'bukti.png',
      mimeType: 'image/png',
      buffer: PNG_1PX,
    });
    await page.getByTestId('upload-proof').click();
    await expect(page.getByTestId('open-order')).toContainText('Menunggu verifikasi admin', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('proof-list')).toBeVisible();
  });

  test('admin menyetujui → undangan menjadi aktif', async ({ page }) => {
    await page.context().clearCookies();
    await login(page, ADMIN);
    await page.goto('/admin/pesanan');

    const card = page
      .locator('[data-testid^="order-card-"]')
      .filter({ hasText: `/${slug}` })
      .first();
    await expect(card).toBeVisible({ timeout: 15_000 });
    const approve = card.locator('[data-testid^="approve-order-"]').first();
    await expect(approve).toBeVisible({ timeout: 15_000 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await approve.click();
    await expect(
      page.getByText('Order disetujui. Undangan otomatis aktif.', { exact: false }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('dasbor menampilkan status AKTIF setelah approval', async ({ page }) => {
    await page.context().clearCookies();
    await login(page, CLIENT);
    await page.goto(`/configuration/${invitationId}`);
    await expect(page.getByTestId('status-banner')).toContainText('Aktif', {
      timeout: 15_000,
    });
  });

  test('client lain tidak bisa membuka halaman aktivasi tenant lain', async ({ page }) => {
    await page.context().clearCookies();
    await login(page, CLIENT_B);
    const response = await page.goto(`/configuration/${invitationId}/activate`);
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('activate-panel')).toHaveCount(0);
  });
});
