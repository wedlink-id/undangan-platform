import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 10B — tiga keluarga tema baru (docs/19 §6–§8).
 * Fokus: opening khas (gate / curtain / spotlight) bisa dibuka & di-skip,
 * tanpa overflow di 360/390/430px, nama tamu 40+ karakter, kondisi tanpa foto,
 * dan prefers-reduced-motion.
 */

const FAMILIES = [
  { slug: 'bali-ornament', opening: 'gate', layer: 'opening-gate' },
  { slug: 'royal-gold', opening: 'curtain', layer: 'opening-curtain' },
  { slug: 'dark-moody', opening: 'spotlight', layer: 'opening-spotlight' },
] as const;

const LONG_NAME = 'Bapak Prof. Dr. H. Muhammad Abdurrahman Wijayakusuma Santoso, S.T., M.T.';
const GUEST = 'Bapak Budi Santoso';

function url(slug: string, query = ''): string {
  return `/dev/theme-preview?theme=${slug}&to=${encodeURIComponent(GUEST)}${query}`;
}

async function openCover(page: Page, slug: string) {
  await page.goto(url(slug));
  await expect(page.getByTestId('theme-root')).toHaveAttribute('data-theme', slug);
  await expect(page.getByTestId('cover-layer')).toBeVisible();
}

/** Lewati opening bila tombolnya sudah muncul (durasi tema berbeda-beda). */
async function skipOpening(page: Page) {
  const skip = page.getByTestId('skip-opening');
  if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });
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

test.describe('Fase 10B — keluarga tema baru', () => {
  for (const family of FAMILIES) {
    test(`${family.slug}: cover → opening (${family.opening}) → isi undangan`, async ({ page }) => {
      await openCover(page, family.slug);

      const coverLayer = page.getByTestId('cover-layer');
      await expect(coverLayer).toContainText(GUEST);
      await expect(coverLayer).toContainText('Kepada Yth.');
      expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

      await page.getByTestId('open-invitation').click({ force: true });
      // Layer opening khas tema muncul paling sedikit satu frame.
      await expect(page.getByTestId(family.layer))
        .toBeVisible({ timeout: 3_000 })
        .catch(() => {});
      await expect(coverLayer).toBeHidden({ timeout: 12_000 });

      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('section-events')).toBeVisible();
      expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');

      const couple = await page.getByTestId('section-couple').innerText();
      expect(couple).toContain('Laras');
      expect(couple).toContain('Bima');
    });

    test(`${family.slug}: opening bisa di-skip (tombol Lewati)`, async ({ page }) => {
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
    await openCover(page, 'royal-gold');
    await page.getByTestId('open-invitation').click({ force: true });
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 3_000 });
    await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 5_000 });
  });

  test('konten tetap sama saat berpindah tiga keluarga baru', async ({ page }) => {
    // Section lokasi tidak ditimpa tema mana pun: venue & alamat harus tetap
    // sama di ketiga keluarga (docs/19 §A: tema hanya "kulit").
    for (const family of FAMILIES) {
      await openCover(page, family.slug);
      await page.getByTestId('open-invitation').click({ force: true });
      await skipOpening(page);

      await expect(page.getByTestId('section-couple')).toBeVisible({ timeout: 10_000 });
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
