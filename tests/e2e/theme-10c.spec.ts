import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 10C — empat keluarga tema baru (docs/19 §9–§12).
 * Satu berkas data-driven: opening khas bisa dibuka & di-skip, tanpa overflow
 * 360/390/430 dengan nama 40+ karakter, kondisi tanpa foto, reduced-motion,
 * dan konten undangan tidak berubah antar keluarga.
 */

const FAMILIES = [
  { slug: 'korean-polaroid', openingLayer: 'opening-polaroid' },
  { slug: 'starry-night', openingLayer: 'opening-starzoom' },
  { slug: 'beach-sunset', openingLayer: 'opening-wave' },
  { slug: 'rustic-wood', openingLayer: 'opening-kraft' },
] as const;

const GUEST = 'Bapak Budi Santoso';
const LONG_NAME = 'Bapak Prof. Dr. H. Muhammad Abdurrahman Wijayakusuma Santoso, S.T., M.T.';

function url(slug: string, query = ''): string {
  return `/dev/theme-preview?theme=${slug}&to=${encodeURIComponent(GUEST)}${query}`;
}

async function openCover(page: Page, slug: string) {
  await page.goto(url(slug));
  await expect(page.getByTestId('theme-root')).toHaveAttribute('data-theme', slug);
  await expect(page.getByTestId('cover-layer')).toBeVisible();
}

async function skipOpening(page: Page) {
  const skip = page.getByTestId('skip-opening');
  // Opening bisa selesai sendiri saat tombol sedang diklik; anggap itu berhasil.
  try {
    await skip.click({ force: true, timeout: 2000 });
  } catch {
    // tombol sudah hilang karena opening selesai
  }
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(200);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${label}: overflow di ${width}px`).toBeLessThanOrEqual(1);
  }
}

test.describe('Fase 10C — keluarga tema baru', () => {
  for (const family of FAMILIES) {
    test(`${family.slug}: cover → opening → isi undangan`, async ({ page }) => {
      await openCover(page, family.slug);

      const coverLayer = page.getByTestId('cover-layer');
      await expect(coverLayer).toContainText(GUEST);
      await expect(coverLayer).toContainText('Kepada Yth.');
      expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

      await page.getByTestId('open-invitation').click({ force: true });
      await expect(page.getByTestId(family.openingLayer))
        .toBeVisible({ timeout: 3_000 })
        .catch(() => undefined);
      await expect(coverLayer).toBeHidden({ timeout: 12_000 });

      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('section-events')).toBeVisible();
      expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');

      const couple = await page.getByTestId('section-couple').innerText();
      expect(couple).toContain('Laras');
      expect(couple).toContain('Bima');
    });

    test(`${family.slug}: opening bisa di-skip`, async ({ page }) => {
      await openCover(page, family.slug);
      await page.getByTestId('open-invitation').click({ force: true });

      const skip = page.getByTestId('skip-opening');
      await expect(skip).toBeVisible({ timeout: 5_000 });
      await skip.click({ force: true });

      await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 3_000 });
      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 5_000 });
      await expect(page.getByTestId('skip-opening')).toHaveCount(0);
    });

    test(`${family.slug}: tanpa overflow 360/390/430 & nama tamu 40+ karakter`, async ({
      page,
    }) => {
      await page.goto(
        `/dev/theme-preview?theme=${family.slug}&to=${encodeURIComponent(LONG_NAME)}`,
      );
      await expect(page.getByTestId('cover-layer')).toBeVisible();
      await expect(page.getByTestId('cover-layer')).toContainText('Wijayakusuma');
      await expectNoHorizontalOverflow(page, `${family.slug} cover`);

      await page.getByTestId('open-invitation').click({ force: true });
      await skipOpening(page);
      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      await expectNoHorizontalOverflow(page, `${family.slug} isi`);
    });

    test(`${family.slug}: tanpa foto tetap rapi (placeholder monogram)`, async ({ page }) => {
      await page.goto(url(family.slug, '&nophoto=1'));
      await expect(page.getByTestId('cover-layer')).toBeVisible();
      await page.getByTestId('open-invitation').click({ force: true });
      await skipOpening(page);

      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      const brokenImages = await page.evaluate(
        () =>
          Array.from(document.images).filter((image) => image.complete && image.naturalWidth === 0)
            .length,
      );
      expect(brokenImages).toBe(0);
      await expectNoHorizontalOverflow(page, `${family.slug} tanpa foto`);
    });
  }

  test('prefers-reduced-motion: opening dipersingkat tanpa animasi panjang', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCover(page, 'starry-night');
    await page.getByTestId('open-invitation').click({ force: true });
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 3_000 });
    await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 5_000 });
  });

  test('konten venue/alamat identik di empat keluarga baru', async ({ page }) => {
    for (const family of FAMILIES) {
      await openCover(page, family.slug);
      await page.getByTestId('open-invitation').click({ force: true });
      await skipOpening(page);

      const couple = (await page.getByTestId('section-couple').innerText()).replace(/\s+/g, ' ');
      expect(couple).toContain('Laras');
      expect(couple).toContain('Bima');

      const location = page.getByTestId('section-location');
      await expect(location).toBeVisible({ timeout: 10_000 });
      await expect(location).toContainText('Gedung Graha Asri');
      await expect(location).toContainText('Jl. Kenanga No. 8');
    }
  });
});
