import { expect, test, type Page } from '@playwright/test';

/**
 * Halaman detail tema (Fase 25A, docs/21 §1).
 * Fokus pada blok yang mengonversi: bukti pemakaian, harga paket, tag filter,
 * dua CTA, tiga langkah, dan pratinjau tersemat yang hemat LCP.
 */

async function gotoDetail(page: Page, slug: string) {
  await page.goto(`/design/${slug}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

test.describe('Detail tema — blok konversi (Fase 25A)', () => {
  test('menampilkan harga paket yang tersedia dan tautan bandingkan', async ({ page }) => {
    await gotoDetail(page, 'minimal-mono');

    const plans = page.getByTestId('detail-plans');
    await expect(plans).toBeVisible();
    await expect(plans).toContainText('Basic');
    // Harga dari tabel plans, bukan angka karangan.
    await expect(plans).toContainText(/Rp\s?50\.000/);

    await expect(page.getByTestId('detail-compare-plans')).toHaveAttribute('href', '/pricelist');
  });

  test('bukti pemakaian tampil hanya bila angkanya cukup', async ({ page }) => {
    // minimal-mono punya usage_count_30d >= 5 di data contoh.
    await gotoDetail(page, 'minimal-mono');
    await expect(page.getByTestId('detail-usage')).toBeVisible();
    await expect(page.getByTestId('detail-usage')).toContainText('30 hari terakhir');

    // vintage-letter berada di bawah ambang, angkanya harus disembunyikan.
    await gotoDetail(page, 'vintage-letter');
    await expect(page.getByTestId('detail-usage')).toHaveCount(0);
  });

  test('dua CTA: buat undangan dan pesan via WhatsApp berisi nama tema', async ({ page }) => {
    await gotoDetail(page, 'rose-garden');

    // CTA utama kini onboarding tanpa kata sandi (Fase 25B).
    // CTA utama kini menuju onboarding tanpa kata sandi (Fase 25B).
    await expect(page.getByTestId('detail-create')).toHaveAttribute(
      'href',
      '/design/buat/rose-garden',
    );

    const wa = page.getByTestId('detail-whatsapp');
    await expect(wa).toBeVisible();
    const href = await wa.getAttribute('href');
    expect(href).toContain('wa.me');
    expect(decodeURIComponent(href ?? '')).toContain('Rose Garden');
  });

  test('tag gaya menaut ke filter katalog dan langsung menyaring', async ({ page }) => {
    await gotoDetail(page, 'minimal-mono');

    const tag = page.getByTestId('detail-gaya-minimalis');
    await expect(tag).toBeVisible();
    await tag.click();

    await expect(page).toHaveURL(/\/design\?gaya=minimalis/);
    await expect(page.getByTestId('design-grid')).toBeVisible();
    await expect(page.getByTestId('catalog-result-count')).toContainText('desain');
  });

  test('tag warna menaut ke ?warna= dan menyaring katalog', async ({ page }) => {
    await gotoDetail(page, 'rose-garden');

    const colour = page.locator('[data-testid^="detail-warna-"]').first();
    await expect(colour).toBeVisible();
    await colour.click();

    await expect(page).toHaveURL(/\/design\?warna=/);
    await expect(page.getByTestId('design-grid')).toBeVisible();
    // Chip warna aktif ditandai aria-pressed.
    await expect(page.locator('[data-testid^="chip-warna-"][aria-pressed="true"]')).toHaveCount(1);
  });

  test('chip warna di katalog mengubah URL dan hasil', async ({ page }) => {
    await page.goto('/design?warna=merah');
    await expect(page.getByTestId('design-grid')).toBeVisible();

    const navy = page.getByTestId('chip-warna-biru');
    await navy.click();
    await expect(page).toHaveURL(/warna=merah,biru|warna=biru,merah/);

    await navy.click();
    await expect(page).not.toHaveURL(/warna=biru/);
  });

  test('tiga langkah dan pratinjau tersemat yang baru dimuat saat diminta', async ({ page }) => {
    await gotoDetail(page, 'vintage-letter');

    const steps = page.getByTestId('detail-steps');
    await expect(steps).toBeVisible();
    await expect(steps).toContainText('Isi nama & email');
    await expect(steps).toContainText('Aktifkan & bagikan');

    // Iframe demo TIDAK dimuat otomatis (hemat LCP).
    await expect(page.getByTestId('detail-embed-frame')).toHaveCount(0);
    await page.getByTestId('detail-embed-load').click();
    await expect(page.getByTestId('detail-embed-frame')).toBeVisible();
  });

  test('detail tema tidak punya overflow horizontal di 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await gotoDetail(page, 'islami-geometric');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
