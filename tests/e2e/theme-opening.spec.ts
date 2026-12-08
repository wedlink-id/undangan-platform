import { expect, test } from '@playwright/test';

const THEMES = [
  { slug: 'minimal-mono', opening: 'fade' },
  { slug: 'rose-garden', opening: 'door' },
  { slug: 'burgundy-vintage', opening: 'envelope' },
  { slug: 'vintage-letter', opening: 'envelope' },
  { slug: 'islami-geometric', opening: 'door' },
  { slug: 'javanese-batik', opening: 'door' },
  { slug: 'bali-ornament', opening: 'gate' },
  { slug: 'royal-gold', opening: 'curtain' },
  { slug: 'dark-moody', opening: 'fade' },
  { slug: 'korean-polaroid', opening: 'scroll' },
  { slug: 'starry-night', opening: 'fade' },
  { slug: 'beach-sunset', opening: 'fade' },
  { slug: 'rustic-wood', opening: 'scroll' },
] as const;

const GUEST = 'Bapak Budi Santoso';

/** CTA tema rose-garden memakai pulse lembut (transform terus berjalan), jadi klik dipaksa stabil. */
async function openInvitation(page: import('@playwright/test').Page) {
  await page.getByTestId('open-invitation').click({ force: true });
}

test.describe('Opening & tombol Buka Undangan (Fase 2)', () => {
  for (const theme of THEMES) {
    test(`tema ${theme.slug}: cover → opening → isi undangan`, async ({ page }) => {
      await page.goto(`/dev/theme-preview?theme=${theme.slug}&to=${encodeURIComponent(GUEST)}`);

      const coverLayer = page.getByTestId('cover-layer');
      const themeRoot = page.getByTestId('theme-root');

      await expect(themeRoot).toHaveAttribute('data-theme', theme.slug);
      await expect(coverLayer).toBeVisible();
      await expect(coverLayer).toContainText(GUEST);
      await expect(coverLayer).toContainText('Kepada Yth.');

      // Scroll terkunci sebelum undangan dibuka
      const lockedOverflow = await page.evaluate(() => document.body.style.overflow);
      expect(lockedOverflow).toBe('hidden');

      const openButton = page.getByTestId('open-invitation');
      await expect(openButton).toBeVisible();
      await openButton.click({ force: true });

      // Cover (dan animasi opening) hilang setelah durasi tema
      await expect(coverLayer).toBeHidden({ timeout: 12_000 });

      // Konten undangan tampil: section dari tema + fallback _shared
      await expect(page.getByTestId('section-hero')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('section-couple')).toBeVisible();
      await expect(page.getByTestId('section-gift')).toBeVisible();

      // Scroll terbuka kembali dan halaman benar-benar bisa digulir
      const unlockedOverflow = await page.evaluate(() => document.body.style.overflow);
      expect(unlockedOverflow).not.toBe('hidden');
      await page.evaluate(() => window.scrollTo(0, 500));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    });
  }

  test('ganti tema tidak mengubah konten (nama tetap Laras & Bima)', async ({ page }) => {
    await page.goto(`/dev/theme-preview?theme=minimal-mono&to=${encodeURIComponent(GUEST)}`);
    await openInvitation(page);
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 12_000 });
    const firstCouple = await page.getByTestId('section-couple').innerText();
    expect(firstCouple).toContain('Laras');
    expect(firstCouple).toContain('Bima');

    await page.getByTestId('theme-link-burgundy-vintage').click();
    await expect(page.getByTestId('theme-root')).toHaveAttribute('data-theme', 'burgundy-vintage');
    await openInvitation(page);
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 12_000 });
    const secondCouple = await page.getByTestId('section-couple').innerText();
    expect(secondCouple).toContain('Laras');
    expect(secondCouple).toContain('Bima');
  });

  test('mode preview menonaktifkan submit RSVP & ucapan', async ({ page }) => {
    await page.goto(`/dev/theme-preview?theme=rose-garden&to=${encodeURIComponent(GUEST)}`);
    await expect(page.getByText('Mode pratinjau — data tidak tersimpan')).toBeVisible();
    await openInvitation(page);
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 12_000 });

    await expect(page.getByTestId('rsvp-submit')).toBeDisabled();
    await expect(page.getByText('Mode pratinjau: konfirmasi tidak dikirim.')).toBeVisible();
  });
});
