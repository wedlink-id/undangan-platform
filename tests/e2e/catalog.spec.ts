import { expect, test, type Page } from '@playwright/test';

/** Tema acuan dari keluarga berbeda (dipakai lintas skenario). */
const THEMES = ['minimal-mono', 'rose-garden', 'vintage-letter', 'korean-polaroid'] as const;

async function gotoCatalog(page: Page, query = '') {
  await page.goto(`/design${query}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

/** Tunggu sampai debounce pencarian menulis URL, lalu grid hasil muncul. */
async function search(page: Page, keyword: string, expected: RegExp, hasResults = true) {
  await page.getByTestId('catalog-search').fill(keyword);
  await expect(page).toHaveURL(expected);
  if (hasResults) await expect(page.getByTestId('design-grid')).toBeVisible();
}

test.describe('Katalog publik (Fase 11)', () => {
  test('judul, tab, dan keadaan "acara lain" yang rapi', async ({ page }) => {
    await gotoCatalog(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Desain undangan');

    await page.getByTestId('catalog-tab-acara-lain').click();
    await expect(page.getByTestId('catalog-other-soon')).toBeVisible();
    await expect(page.getByTestId('catalog-other-soon')).toContainText('segera hadir');
    await expect(page).toHaveURL(/tab=acara-lain/);

    await page.getByTestId('catalog-tab-pernikahan').click();
    await expect(page.getByTestId('catalog-rows')).toBeVisible();
  });

  test('baris kurasi: Top 10, Baru rilis, kategori, dan Luxury', async ({ page }) => {
    await gotoCatalog(page);
    const top = page.getByTestId('catalog-row-top');
    await expect(top).toBeVisible();
    const firstCard = top.locator('article').first();
    await expect(firstCard).toBeVisible();
    // Angka besar outline untuk peringkat Top 10.
    await expect(firstCard.getByText('1', { exact: true })).toBeVisible();

    // Baris baru rilis & luxury hanya muncul bila datanya ada.
    for (const id of ['baru', 'luxury']) {
      const row = page.getByTestId(`catalog-row-${id}`);
      if ((await row.count()) > 0) await expect(row.locator('article').first()).toBeVisible();
    }
    const luxury = page.getByTestId('catalog-row-luxury');
    if ((await luxury.count()) > 0) {
      await expect(luxury.locator('h2')).toHaveClass(/font-script/);
    }
  });

  test('chip multi-pilih, URL bisa dibagikan, dan tombol back bekerja', async ({ page }) => {
    await gotoCatalog(page);
    await page.getByTestId('chip-gaya-floral').click();
    await expect(page).toHaveURL(/gaya=floral/);
    await expect(page.getByTestId('chip-gaya-floral')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('design-grid')).toBeVisible();

    await page.getByTestId('chip-gaya-adat').click();
    await expect(page).toHaveURL(/gaya=(adat%2Cfloral|adat,floral|floral%2Cadat|floral,adat)/);
    await expect(page.getByTestId('catalog-result-count')).toBeVisible();

    // Filter aktif bisa dibagikan: buka URL yang sama di tab lain.
    const shared = page.url();
    const sharedPage = await page.context().newPage();
    await sharedPage.goto(shared);
    await expect(sharedPage.getByTestId('chip-gaya-adat')).toHaveAttribute('aria-pressed', 'true');
    await expect(sharedPage.getByTestId('chip-gaya-floral')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(sharedPage.getByTestId('design-grid')).toBeVisible();
    await sharedPage.close();

    // Back melepas chip terakhir, back lagi kembali ke baris kurasi.
    await page.goBack();
    await expect(page.getByTestId('chip-gaya-floral')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('chip-gaya-adat')).toHaveAttribute('aria-pressed', 'false');
    await page.goBack();
    await expect(page.getByTestId('chip-gaya-floral')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('catalog-rows')).toBeVisible();
  });

  test('pencarian mencakup nama tema, tag, dan warna', async ({ page }) => {
    await gotoCatalog(page);
    await search(page, 'jawa', /q=jawa/);
    await expect(page.getByTestId('design-card-javanese-batik')).toBeVisible();
    await expect(page.getByTestId('design-card-minimal-mono')).toHaveCount(0);

    // Warna palet tema ikut dicari (hex tanpa #).
    await search(page, 'c9a24b', /q=c9a24b/);
    await expect(page.getByTestId('design-card-javanese-batik')).toBeVisible();

    await search(page, 'zzz-tidak-ada', /q=zzz-tidak-ada/, false);
    await expect(page.getByTestId('catalog-empty')).toBeVisible();
    await expect(page.getByTestId('design-grid')).toHaveCount(0);
  });

  test('hasil kosong memberi saran filter lain', async ({ page }) => {
    await gotoCatalog(page, '?gaya=game&q=tidakada');
    const empty = page.getByTestId('catalog-empty');
    await expect(empty).toBeVisible();
    await expect(empty).toContainText('Belum ada desain');
    const suggestions = page.locator('[data-testid^="suggest-"]');
    expect(await suggestions.count()).toBeGreaterThan(0);
    await suggestions.first().click();
    await expect(page.getByTestId('catalog-result-count')).toBeVisible();
  });

  test('halaman detail tema: galeri varian, fitur, paket, dan tema serupa', async ({ page }) => {
    await page.goto('/design/rose-garden');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Rose Garden');
    await expect(page.getByTestId('detail-mockup')).toBeVisible();
    await expect(page.getByTestId('detail-variants')).toBeVisible();
    await expect(page.getByText('Yang Anda dapat')).toBeVisible();
    await expect(page.getByText('Paket minimum')).toBeVisible();
    await expect(page.getByTestId('detail-try')).toHaveAttribute(
      'href',
      /\/design\/coba\/rose-garden\?varian=/,
    );
    await expect(page.getByTestId('detail-create')).toHaveAttribute(
      'href',
      /\/configuration\/new\?theme=rose-garden/,
    );
    await expect(page.getByTestId('detail-similar')).toBeVisible();
  });

  test('detail tema: varian menukar mockup & meta halaman terisi', async ({ page }) => {
    await page.goto('/design/rose-garden');
    const mockup = page.getByTestId('detail-mockup');
    const before = await mockup.getAttribute('src');
    const variantButtons = page.locator('[data-testid^="detail-variant-"]');
    expect(await variantButtons.count()).toBeGreaterThan(1);
    await variantButtons.nth(1).click();
    await expect(variantButtons.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(mockup).not.toHaveAttribute('src', before ?? '');

    await expect(page).toHaveTitle(/Rose Garden/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      /Rose Garden/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /\/design\/rose-garden$/,
    );
  });

  test('detail tema tak dikenal → 404', async ({ page }) => {
    const response = await page.goto('/design/tema-tidak-ada');
    expect(response?.status()).toBe(404);
  });

  test('demo mendukung ?varian= dan banner "Gunakan desain ini"', async ({ page }) => {
    await page.goto('/design/coba/korean-polaroid?varian=cream');
    const themeRoot = page.getByTestId('theme-root');
    await expect(themeRoot).toBeVisible({ timeout: 20_000 });
    await expect(themeRoot).toHaveAttribute('data-theme', 'korean-polaroid');
    await expect(page.getByTestId('use-theme')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Detail' })).toHaveAttribute(
      'href',
      '/design/korean-polaroid',
    );
  });

  test('banner konsultasi bisa ditutup dan penutupannya diingat', async ({ page }) => {
    await gotoCatalog(page);
    const banner = page.getByTestId('floating-consult');
    await expect(banner).toBeVisible();
    await expect(banner.getByTestId('floating-consult-cta')).toHaveAttribute(
      'href',
      /wa\.me|whatsapp/,
    );
    await banner.getByTestId('floating-consult-close').click();
    await expect(banner).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('floating-consult')).toHaveCount(0);

    // Penanda dihapus → banner muncul lagi (dan storage rusak tidak mematikan halaman).
    await page.evaluate(() => {
      try {
        window.localStorage.removeItem('katalog:konsultasi-ditutup');
      } catch {
        /* diabaikan */
      }
    });
    await page.reload();
    await expect(page.getByTestId('floating-consult')).toBeVisible();
  });

  test('bukti sosial hanya tampil bila ambang data nyata tercapai', async ({ page }) => {
    await gotoCatalog(page);
    // Data seed di bawah ambang → toast tidak boleh muncul (angka tidak dikarang).
    await expect(page.getByTestId('social-proof-toast')).toHaveCount(0);
  });

  test('carousel: tombol panah, aria-label, dan mentok di ujung', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await gotoCatalog(page);
    const row = page.getByTestId('catalog-row-top');
    const scroller = row.locator('ul').first();
    const prev = row.getByRole('button', { name: 'Geser ke kiri' });
    const next = row.getByRole('button', { name: 'Geser ke kanan' });

    await expect(next).toBeVisible();
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
    await next.click();
    await expect(prev).toBeEnabled();
    // Geser memakai smooth scroll → tunggu sampai posisinya benar-benar pindah.
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollLeft), { timeout: 5000 })
      .toBeGreaterThan(50);

    // Wadah geser bisa difokus keyboard (a11y) dan punya label.
    await scroller.focus();
    await expect(scroller).toBeFocused();
    await expect(scroller).toHaveAttribute('aria-label', 'Top 10');
  });

  test('chip bisa dioperasikan keyboard', async ({ page }) => {
    await gotoCatalog(page);
    await page.getByTestId('chip-gaya-elegan').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('design-grid')).toBeVisible();
    await expect(page.getByTestId('chip-gaya-elegan')).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/gaya=elegan/);
  });

  test('layout responsif 360/390/430 tanpa scroll horizontal', async ({ page }) => {
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await gotoCatalog(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      await expect(page.getByTestId('catalog-search')).toBeVisible();
    }
  });

  test('varian warna di kartu menukar mockup', async ({ page }) => {
    await gotoCatalog(page, '?q=polaroid');
    const card = page.getByTestId('design-card-korean-polaroid');
    await expect(card).toBeVisible();
    const image = card.locator('img');
    const before = await image.getAttribute('src');
    const variants = card.locator('[data-testid^="design-card-korean-polaroid-variant-"]');
    expect(await variants.count()).toBeGreaterThan(1);
    await variants.nth(1).click();
    await expect(image).not.toHaveAttribute('src', before ?? '');
  });

  test('setiap tema bisa ditemukan lewat pencarian', async ({ page }) => {
    for (const slug of THEMES) {
      await gotoCatalog(page, `?q=${slug}`);
      await expect(page.getByTestId(`design-card-${slug}`)).toBeVisible();
    }
  });
});
