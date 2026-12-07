import { expect, test } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };

test.describe('Katalog & demo tema', () => {
  test('beranda menautkan katalog, harga, dan dasbor', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Desain' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Harga' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Lihat desain' })).toBeVisible();
    await page.getByRole('link', { name: 'Lihat desain' }).click();
    await expect(page).toHaveURL(/\/design$/);
  });

  test('/design menampilkan grid + filter kategori/paket + info desain', async ({ page }) => {
    await page.goto('/design');
    await expect(page.getByTestId('design-grid')).toBeVisible();
    await expect(page.getByTestId('design-card-minimal-mono')).toBeVisible();
    await expect(page.getByTestId('design-card-rose-garden')).toBeVisible();
    await expect(page.getByTestId('design-card-burgundy-vintage')).toBeVisible();

    // Filter kategori floral → hanya rose-garden (kategori floral).
    await page.getByLabel('Filter kategori').selectOption('floral');
    await expect(page.getByTestId('design-card-rose-garden')).toBeVisible();
    await expect(page.getByTestId('design-card-minimal-mono')).toHaveCount(0);

    await page.getByLabel('Filter kategori').selectOption('semua');
    await page.getByLabel('Filter paket').selectOption('basic');
    await expect(page.getByTestId('design-card-minimal-mono')).toBeVisible();
    await expect(page.getByTestId('design-card-rose-garden')).toHaveCount(0);

    await page.getByLabel('Filter paket').selectOption('semua');
    await page.getByRole('button', { name: 'Info desain' }).first().click();
    await expect(page.getByTestId('design-info')).toBeVisible();
    await expect(page.getByTestId('design-info')).toContainText('Pembuka');
  });

  test('/design/coba/[slug] memuat data contoh & tema sesuai', async ({ page }) => {
    await page.goto('/design/coba/rose-garden');
    const themeRoot = page.getByTestId('theme-root');
    await expect(themeRoot).toBeVisible({ timeout: 20_000 });
    await expect(themeRoot).toHaveAttribute('data-theme', 'rose-garden');
    await expect(themeRoot).toContainText('Laras');
    await expect(themeRoot).toContainText('Bima');
    await expect(page.getByTestId('use-theme')).toBeVisible();

    // Slug tema tak dikenal → 404.
    const response = await page.goto('/design/coba/tidak-ada');
    expect(response?.status()).toBe(404);
  });

  test('tombol "Gunakan desain ini" membuat undangan dengan tema tersebut', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/design/coba/burgundy-vintage');
    await page.getByTestId('use-theme').click();

    // Belum login → diarahkan ke login dengan next kembali ke demo.
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
    await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/design\/coba\/burgundy-vintage$/, { timeout: 15_000 });

    await page.waitForLoadState('networkidle');
    await page.getByTestId('use-theme').click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10_000 });
    const bride = `Sekar ${Date.now().toString(36).slice(-4)}`;
    await page.locator('#catalog-bride').fill(bride);
    await page.locator('#catalog-groom').fill('Damar');
    const slug = `demo-${Date.now().toString(36)}`;
    await page.locator('#catalog-slug').fill(slug);
    await expect(page.getByTestId('catalog-slug-status')).toContainText('tersedia', {
      timeout: 10_000,
    });
    await page.getByRole('button', { name: 'Buat undangan ini' }).click();

    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'), { timeout: 20_000 });
    await expect(page.getByTestId('welcome-card')).toContainText(bride);
    await expect(page.getByText('/burgundy-vintage')).toHaveCount(0);

    const id = new URL(page.url()).pathname.split('/').pop();
    await page.goto(`/configuration/${id}/appearance`);
    await expect(page.getByTestId('theme-grid')).toBeVisible();
    await expect(page.getByTestId('theme-grid')).toContainText('Burgundy Vintage');
    await expect(page.getByTestId('theme-grid')).toContainText('Dipakai');
  });

  test('/pricelist membaca paket dari tabel plans', async ({ page }) => {
    await page.goto('/pricelist');
    await expect(page.getByTestId('plan-grid')).toBeVisible();
    for (const tier of ['basic', 'premium', 'eksklusif', 'luxury']) {
      await expect(page.getByTestId(`plan-${tier}`)).toBeVisible();
    }
    await expect(page.getByTestId('plan-basic')).toContainText('Rp');
    await expect(page.getByTestId('plan-luxury')).toContainText('Tamu tanpa batas');
    await expect(page.getByTestId('plan-basic')).toContainText('Galeri 2 foto');
  });
});
