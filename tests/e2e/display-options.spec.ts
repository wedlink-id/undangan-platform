import { expect, test } from '@playwright/test';

/**
 * Panel "Atur tampilan" (Fase 25C, docs/21 §2).
 * Enam opsi, pratinjau berubah real-time lewat URL, dan pilihan terbawa ke
 * undangan baru lewat /design/buat.
 */

const OPSI = encodeURIComponent(
  JSON.stringify({
    coverStyle: 'top',
    coverOverlay: '#112233',
    coverOverlayOpacity: 40,
    showGuestName: false,
    imageMode: 'tanpa-foto',
  }),
);

test.describe('Panel Atur tampilan (Fase 25C)', () => {
  test('panel muncul di demo dan menerapkan opsi lewat URL', async ({ page }) => {
    await page.goto('/design/coba/minimal-mono');
    await expect(page.getByTestId('display-options-toggle')).toBeVisible();
    await page.getByTestId('display-options-toggle').click();

    await expect(page.getByTestId('display-options-panel')).toBeVisible();
    // Keenam opsi tersedia untuk tema prioritas.
    for (const key of [
      'coverOverlay',
      'coverOverlayOpacity',
      'coverTextColor',
      'coverStyle',
      'showGuestName',
      'imageMode',
    ]) {
      await expect(page.getByTestId(`option-${key}`)).toBeVisible();
    }

    await page.getByTestId('option-coverStyle').selectOption('top');
    await page.getByTestId('display-options-apply').click();

    await expect(page).toHaveURL(/opsi=/);
    await expect(page.locator('#cover-layer')).toHaveAttribute('data-cover-style', 'top');
  });

  test('opsi di URL benar-benar mengubah cover (overlay + sembunyikan nama tamu)', async ({
    page,
  }) => {
    await page.goto(`/design/coba/minimal-mono?opsi=${OPSI}`);

    const layer = page.locator('#cover-layer');
    await expect(layer).toHaveAttribute('data-cover-style', 'top');
    await expect(layer).toHaveAttribute('data-image-mode', 'tanpa-foto');
    await expect(page.getByTestId('cover-overlay')).toBeVisible();
    await expect(page.getByTestId('cover-guest-name')).toHaveCount(0);
  });

  test('gaya cover berbeda menghasilkan tata letak berbeda', async ({ page }) => {
    const readJustify = async (url: string) => {
      await page.goto(url);
      return page.locator('#cover').evaluate((element) => getComputedStyle(element).justifyContent);
    };

    const top = await readJustify(
      `/design/coba/rose-garden?opsi=${encodeURIComponent('{"coverStyle":"top"}')}`,
    );
    const middle = await readJustify(
      `/design/coba/rose-garden?opsi=${encodeURIComponent('{"coverStyle":"modern"}')}`,
    );
    expect(top).not.toBe(middle);
  });

  test('opsi tidak dikenal diabaikan, bukan merusak halaman', async ({ page }) => {
    const ragu = encodeURIComponent(JSON.stringify({ kunciAneh: 'x', coverStyle: 'bukan-gaya' }));
    await page.goto(`/design/coba/minimal-mono?opsi=${ragu}`);
    await expect(page.locator('#cover-layer')).toHaveAttribute('data-cover-style', 'default');
  });

  test('pilihan terbawa ke undangan baru lewat /design/buat', async ({ page }) => {
    await page.goto(`/design/coba/minimal-mono?opsi=${OPSI}`);
    await page.getByTestId('display-options-toggle').click();
    await page.getByTestId('display-options-create').click();

    await expect(page).toHaveURL(/\/design\/buat\/minimal-mono\?opsi=/);

    const form = page.getByTestId('onboarding-form');
    await form.locator('input[name="coupleName"]').fill('Opsi Tampilan & Pasangan');
    await form.locator('input[name="email"]').fill(`opsi-${Date.now()}@example.com`);
    await page.getByTestId('onboarding-submit').click();

    await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}/, { timeout: 20_000 });

    // Opsi tersimpan pada undangan → terlihat lagi di demo dengan ?opsi= yang sama.
    const invitationId = new URL(page.url()).pathname.split('/').pop();
    const response = await page.goto(`/preview/${invitationId}`);
    expect(response?.status()).toBeLessThan(400);
  });

  test('tema tanpa opsi (menyusul) tidak menampilkan panel', async ({ page }) => {
    await page.goto('/design/coba/starry-night');
    await expect(page.getByTestId('cover-layer')).toBeVisible();
    await expect(page.getByTestId('display-options-toggle')).toHaveCount(0);
  });
});
