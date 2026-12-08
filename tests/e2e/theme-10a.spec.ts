import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 10A — tiga keluarga tema baru (docs/19 §3–§5).
 * Fokus: opening bisa dibuka & di-skip, konten tetap, tanpa overflow di
 * 360/390/430px, nama tamu 40+ karakter, dan kondisi tanpa foto.
 */

const FAMILIES = [
  { slug: 'vintage-letter', name: 'Vintage Letter', opening: 'envelope' },
  { slug: 'islami-geometric', name: 'Islami Geometric', opening: 'door' },
  { slug: 'javanese-batik', name: 'Javanese Batik', opening: 'door' },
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

test.describe('Fase 10A — keluarga tema baru', () => {
  for (const family of FAMILIES) {
    test(`${family.slug}: cover → opening (${family.opening}) → isi undangan`, async ({ page }) => {
      await openCover(page, family.slug);

      const coverLayer = page.getByTestId('cover-layer');
      await expect(coverLayer).toContainText(GUEST);
      await expect(coverLayer).toContainText('Kepada Yth.');

      // Scroll terkunci sebelum dibuka.
      expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

      await page.getByTestId('open-invitation').click({ force: true });
      await expect(coverLayer).toBeHidden({ timeout: 12_000 });

      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('section-couple')).toBeVisible();
      await expect(page.getByTestId('section-gift')).toBeVisible();
      expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');

      // Nama mempelai sama dengan data contoh (konten tidak berubah karena tema).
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

      // Isi undangan langsung tampil tanpa menunggu durasi opening penuh.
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
      // Lewati opening supaya seluruh section sudah ter-render saat diukur.
      const skip = page.getByTestId('skip-opening');
      if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });
      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });

      await expectNoHorizontalOverflow(page, `${family.slug} isi`);
    });

    test(`${family.slug}: tanpa foto tetap rapi (placeholder monogram)`, async ({ page }) => {
      await page.goto(url(family.slug, '&nophoto=1'));
      await expect(page.getByTestId('cover-layer')).toBeVisible();
      await page.getByTestId('open-invitation').click({ force: true });

      const skip = page.getByTestId('skip-opening');
      if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });

      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      // Placeholder memakai monogram inisial, bukan gambar rusak.
      const brokenImages = await page.evaluate(
        () =>
          Array.from(document.images).filter((image) => image.complete && image.naturalWidth === 0)
            .length,
      );
      expect(brokenImages).toBe(0);
      await expectNoHorizontalOverflow(page, `${family.slug} tanpa foto`);
    });
  }

  test('prefers-reduced-motion: opening dipersingkat, tanpa animasi panjang', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCover(page, 'vintage-letter');
    await page.getByTestId('open-invitation').click({ force: true });
    // Durasi dipotong ke ~0.3 dtk (docs/19 §A).
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 3_000 });
    await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 5_000 });
  });

  test('ganti antar tiga keluarga baru tidak mengubah konten', async ({ page }) => {
    // Data acara diambil dari konten JSON yang sama, jadi harus identik di semua
    // keluarga (docs/19 §A: tema hanya "kulit", konten tetap).
    const events: string[] = [];
    for (const family of FAMILIES) {
      await openCover(page, family.slug);
      await page.getByTestId('open-invitation').click({ force: true });
      const skip = page.getByTestId('skip-opening');
      if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });

      await expect(page.getByTestId('section-couple')).toBeVisible({ timeout: 10_000 });
      const coupleText = (await page.getByTestId('section-couple').innerText()).replace(
        /\s+/g,
        ' ',
      );
      expect(coupleText).toContain('Laras');
      expect(coupleText).toContain('Bima');

      await expect(page.getByTestId('section-events')).toBeVisible({ timeout: 10_000 });
      const eventText = (await page.getByTestId('section-events').innerText()).replace(/\s+/g, ' ');
      // Teks tombol simpan-ke-kalender dibuat oleh _shared, jadi identik antar tema.
      events.push(eventText);
    }

    expect(events[0]).toContain('2027');
    expect(new Set(events).size).toBe(1);
  });
});
