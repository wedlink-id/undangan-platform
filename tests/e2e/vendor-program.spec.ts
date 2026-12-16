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
    // Jumlah sisa kuota berupa angka (state mock dipakai bersama antar proyek).
    await expect(page.getByTestId('vendor-quota-total')).toContainText(/^\d+$/);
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

  /**
   * Vendor uji khusus describe ini (satu per proyek Playwright) supaya saldo
   * poin/kuota tidak bercampur dengan vendor seed dan tidak saling memengaruhi
   * antara proyek mobile & desktop yang berbagi state mock server.
   */
  const PNG_1PX = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/wD/6XwAAAAASUVORK5CYII=',
    'base64',
  );
  const suffix = `${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 5)}`;
  const businessName = `Mitra Aktivasi ${suffix}`;
  const vendorUser = { email: `mitra-${suffix}@undangan.test`, password: 'Rahasia123!' };
  let vendorSlug = '';

  async function adminVendorRow(page: Page) {
    await login(page, ADMIN);
    await page.goto('/admin/program-vendor');
    await expect(page.getByTestId('admin-vendor-list')).toBeVisible({ timeout: 20_000 });
    const row = page
      .locator('[data-testid="admin-vendor-list"] > li')
      .filter({ hasText: businessName });
    await expect(row).toBeVisible({ timeout: 15_000 });
    return row;
  }

  /** Vendor membuat klien + undangan trial untuk klien itu lewat UI. */
  async function createDraftInvitation(page: Page, slug: string, theme = 'minimal-mono') {
    // Selalu mulai dari sesi vendor yang bersih (bisa saja masih admin).
    await page.context().clearCookies();
    await login(page, vendorUser);
    await page.goto('/mitra');
    const clientName = `Klien ${suffix}`;
    await page.getByTestId('client-name').fill(clientName);
    await page.getByTestId('client-email').fill(`klien-${slug}@undangan.test`);
    await page.getByTestId('client-create').click();
    await expect(page.getByTestId('client-result')).toContainText('dibuat', { timeout: 20_000 });

    const row = page.getByTestId('vendor-client-row').filter({ hasText: clientName }).last();
    const href = (await row.getAttribute('href')) ?? '';
    const clientId = href.split('/').pop() ?? '';
    await page.goto(href);
    await page.getByTestId('client-new-invitation').click();
    await expect(page.getByTestId('owner-banner')).toContainText(clientName);
    await page.getByTestId(`theme-option-${theme}`).click();
    await page.getByPlaceholder('Laras').fill('Ayu');
    await page.getByPlaceholder('Bima').fill('Danu');
    await page.getByTestId('slug-input').fill(slug);
    await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('submit-invitation').click();
    await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}$/, { timeout: 20_000 });
    const invitationId = new URL(page.url()).pathname.split('/').pop() ?? '';
    return { clientId, invitationId };
  }

  async function openClientInvitation(page: Page, clientId: string, invitationId: string) {
    await page.goto(`/mitra/klien/${clientId}`);
    await expect(page.getByTestId(`vendor-activate-${invitationId}`)).toBeVisible({
      timeout: 15_000,
    });
  }

  test('menyiapkan vendor uji untuk alur aktivasi', async ({ page }) => {
    vendorSlug = `mitra-aktivasi-${suffix}`;
    await page.goto('/register?as=vendor');
    await page.getByLabel('Nama lengkap').fill('Vendor Aktivasi');
    await page.getByLabel('Nama usaha').fill(businessName);
    await page.getByLabel('Slug portofolio').fill(vendorSlug);
    await page.getByLabel('Email', { exact: true }).fill(vendorUser.email);
    await page.getByLabel('Kata sandi', { exact: true }).fill(vendorUser.password);
    await page.getByLabel('Ulangi kata sandi').fill(vendorUser.password);
    await page.getByRole('button', { name: /Daftar/ }).click();
    await expect(page).toHaveURL(/\/mitra$/, { timeout: 20_000 });
    await expect(page.getByTestId('vendor-nav')).toBeVisible();
  });

  test('kuota bundel diterbitkan admin, lalu aktivasi memakai kuota → undangan aktif', async ({
    page,
  }) => {
    const row = await adminVendorRow(page);
    await row.locator('[data-testid^="bundle-plan-"]').selectOption('basic');
    await row.locator('[data-testid^="bundle-qty-"]').fill('1');
    await row.locator('[data-testid^="bundle-amount-"]').fill('45500');
    await row.locator('[data-testid^="bundle-issue-"]').click();
    await expect(row.locator('[data-testid^="bundle-message-"]')).toContainText('diterbitkan', {
      timeout: 20_000,
    });
    await page.context().clearCookies();

    await login(page, vendorUser);
    await page.goto('/mitra');
    await expect(page.getByTestId('vendor-quota-total')).toContainText('1', { timeout: 15_000 });

    const slug = `aktif-kuota-${suffix}`;
    const { clientId, invitationId } = await createDraftInvitation(page, slug);

    await openClientInvitation(page, clientId, invitationId);
    await page.getByTestId(`vendor-quote-${invitationId}`).click();
    const quote = page.getByTestId(`vendor-quote-result-${invitationId}`);
    await expect(quote).toContainText('kuota', { timeout: 15_000 });
    await expect(quote).toContainText(/sisa Rp\s*0/);
    await page.getByTestId(`vendor-activate-go-${invitationId}`).click();
    // Setelah aktif, tombol aktivasi dilepas dan baris undangan menjadi active.
    await expect(page.getByTestId('client-invitations')).toContainText(`/${slug}`);
    await expect(page.getByTestId('client-invitations')).toContainText('active', {
      timeout: 20_000,
    });
    await expect(page.getByTestId(`vendor-activate-${invitationId}`)).toHaveCount(0);

    await page.goto('/mitra');
    await expect(page.getByTestId('vendor-quota-total')).toContainText('0', { timeout: 15_000 });
    await expect(page.getByTestId('vendor-points-history')).toContainText('Reward aktivasi');
  });

  test('poin reward memotong tagihan aktivasi berikutnya (lunas Rp0)', async ({ page }) => {
    const row = await adminVendorRow(page);
    await row.getByLabel(/Koreksi poin/).fill('60000');
    await row.getByLabel(/Alasan koreksi/).fill('Saldo uji potong tagihan');
    await row.locator('[data-testid^="save-points-"]').click();
    await expect(row.getByText('Poin dikoreksi dan tercatat')).toBeVisible({ timeout: 20_000 });
    await page.context().clearCookies();

    const slug = `aktif-poin-${suffix}`;
    const { clientId, invitationId } = await createDraftInvitation(page, slug);

    await openClientInvitation(page, clientId, invitationId);
    await page.getByTestId(`vendor-quote-${invitationId}`).click();
    const quote = page.getByTestId(`vendor-quote-result-${invitationId}`);
    await expect(quote).toContainText('poin', { timeout: 15_000 });
    await expect(quote).toContainText(/sisa Rp\s*0/);
    await page.getByTestId(`vendor-activate-go-${invitationId}`).click();
    await expect(page.getByTestId('client-invitations')).toContainText('active', {
      timeout: 20_000,
    });

    await page.goto('/mitra');
    await expect(page.getByTestId('vendor-points-history')).toContainText('Potong tagihan');
  });

  test('sisa tagihan lewat jalur pembayaran: order dibuat, admin setujui → aktif + poin', async ({
    page,
  }) => {
    const slug = `aktif-sisa-${suffix}`;
    const { clientId, invitationId } = await createDraftInvitation(page, slug);

    await openClientInvitation(page, clientId, invitationId);
    await page.getByTestId(`vendor-quote-${invitationId}`).click();
    await expect(page.getByTestId(`vendor-quote-result-${invitationId}`)).toBeVisible({
      timeout: 15_000,
    });
    await page.getByTestId(`vendor-activate-go-${invitationId}`).click();
    await expect(page.getByText(/jalur pembayaran/)).toBeVisible({ timeout: 20_000 });
    // Belum aktif: masih menunggu pembayaran.
    await expect(page.getByTestId(`vendor-activate-${invitationId}`)).toBeVisible();

    // Vendor membuka halaman pembayaran (jalur yang sama dengan aktivasi biasa)
    // lalu mengunggah bukti transfer.
    await page.getByTestId(`vendor-pay-${invitationId}`).click();
    await expect(page).toHaveURL(new RegExp(`/configuration/${invitationId}/activate$`));
    await expect(page.getByTestId('open-order')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('proof-file').setInputFiles({
      name: 'bukti.png',
      mimeType: 'image/png',
      buffer: PNG_1PX,
    });
    await page.getByTestId('upload-proof').click();
    await expect(page.getByTestId('open-order')).toContainText('Menunggu verifikasi admin', {
      timeout: 20_000,
    });

    await page.context().clearCookies();
    await login(page, ADMIN);
    await page.goto('/admin/pesanan');
    await page
      .getByTestId('order-filters')
      .getByRole('button', { name: 'Semua', exact: true })
      .click();
    const card = page
      .locator('[data-testid^="order-card-"]')
      .filter({ hasText: `/${slug}` })
      .first();
    await expect(card).toBeVisible({ timeout: 20_000 });
    await card.locator('[data-testid^="approve-order-"]').first().click();
    await expect(
      page.getByText('Order disetujui. Undangan otomatis aktif.', { exact: false }),
    ).toBeVisible({ timeout: 20_000 });

    await page.context().clearCookies();
    await login(page, vendorUser);
    await page.goto(`/mitra/klien/${clientId}`);
    await expect(page.getByTestId('client-invitations')).toContainText('active', {
      timeout: 20_000,
    });
    await page.goto('/mitra');
    await expect(page.getByTestId('vendor-points-history')).toContainText('Reward aktivasi');
  });
});
