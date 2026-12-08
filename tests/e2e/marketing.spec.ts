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

  test('/design menampilkan baris kurasi, chip filter, dan pencarian', async ({ page }) => {
    await page.goto('/design');
    await expect(page.getByTestId('catalog-rows')).toBeVisible();
    await expect(page.getByTestId('catalog-row-top')).toBeVisible();
    await expect(page.locator('[data-testid$="-card-minimal-mono"]').first()).toBeVisible();
    await expect(page.locator('[data-testid$="-card-vintage-letter"]').first()).toBeVisible();

    // Chip gaya "Floral" → hasil grid, URL ikut berubah (bisa dibagikan).
    await page.getByTestId('chip-gaya-floral').click();
    await expect(page.getByTestId('design-grid')).toBeVisible();
    await expect(page.getByTestId('design-card-rose-garden')).toBeVisible();
    await expect(page.getByTestId('design-card-minimal-mono')).toHaveCount(0);
    await expect(page).toHaveURL(/gaya=floral/);

    // Chip paket ikut menyaring hasil yang sama.
    await page.getByTestId('chip-gaya-floral').click();
    await expect(page.getByTestId('catalog-rows')).toBeVisible();
    await expect(page).toHaveURL((url) => new URL(url).pathname === '/design');

    await page.getByTestId('catalog-search').fill('mono');
    await expect(page).toHaveURL(/q=mono/);
    await expect(page.getByTestId('design-card-minimal-mono')).toBeVisible();
    await expect(page.getByTestId('design-card-rose-garden')).toHaveCount(0);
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
    await page.goto('/design/coba/vintage-letter');
    await page.getByTestId('use-theme').click();

    // Belum login → ke login dulu, lalu kembali ke pembuatan undangan dengan
    // tema yang tadi dicoba sudah terpilih (Fase 11 §2.8).
    expect(page.url()).toContain('/login?next=');
    await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
    await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page.waitForURL((url) => url.pathname === '/configuration/new', { timeout: 15_000 });
    const target = new URL(page.url());
    expect(target.searchParams.get('theme')).toBe('vintage-letter');

    // Tema dari katalog sudah terpilih di form.
    await expect(page.getByTestId('theme-option-vintage-letter')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const bride = `Sekar ${Date.now().toString(36).slice(-4)}`;
    await page.getByLabel('Mempelai wanita').fill(bride);
    await page.getByLabel('Mempelai pria').fill('Damar');
    const slug = `demo-${Date.now().toString(36)}`;
    await page.getByTestId('slug-input').fill(slug);
    await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('submit-invitation').click();

    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'), { timeout: 20_000 });
    await expect(page.getByTestId('welcome-card')).toContainText(bride);
    await expect(page.getByText('/vintage-letter')).toHaveCount(0);

    const id = new URL(page.url()).pathname.split('/').pop();
    await page.goto(`/configuration/${id}/appearance`);
    await expect(page.getByTestId('theme-grid')).toBeVisible();
    await expect(page.getByTestId('theme-grid')).toContainText('Vintage Letter');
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
