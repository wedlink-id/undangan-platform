import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 26B (docs/22 §2): kuis tema, bandingkan, dan favorit.
 * Semua state katalog berasal dari data nyata; tes memakai tiga tema yang
 * selalu terbit (minimal-mono, rose-garden, vintage-letter).
 */

const THEMES = ['minimal-mono', 'rose-garden', 'vintage-letter'] as const;

async function openCatalog(page: Page) {
  await page.goto('/design');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Desain undangan');
}

test.describe('Kuis tema', () => {
  test('tiga pertanyaan menghasilkan rekomendasi dan tautan filter', async ({ page }) => {
    await page.goto('/design/kuis');
    await expect(page.getByTestId('theme-quiz')).toBeVisible();

    await page.getByTestId('quiz-option-gaya-minimalis').click();
    await page.getByTestId('quiz-next').click();
    await page.getByTestId('quiz-option-suasana-tenang').click();
    await page.getByTestId('quiz-next').click();
    await page.getByTestId('quiz-option-warna-netral').click();
    await page.getByTestId('quiz-next').click();

    await expect(page.getByTestId('quiz-result')).toBeVisible();
    const grid = page.getByTestId('quiz-results-grid');
    await expect(grid).toBeVisible();
    expect(await grid.locator('article').count()).toBeGreaterThanOrEqual(3);

    await page.getByTestId('quiz-filter-link').click();
    await expect(page).toHaveURL(/\/design\?.*gaya=minimalis/);
    await expect(page.getByTestId('design-grid')).toBeVisible();
  });

  test('bisa mengulang kuis dari awal', async ({ page }) => {
    await page.goto('/design/kuis');
    await page.getByTestId('quiz-option-gaya-adat').click();
    await page.getByTestId('quiz-next').click();
    await page.getByTestId('quiz-option-suasana-hangat').click();
    await page.getByTestId('quiz-next').click();
    await page.getByTestId('quiz-option-warna-merah').click();
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-result')).toBeVisible();

    await page.getByTestId('quiz-restart').click();
    await expect(page.getByTestId('quiz-question')).toBeVisible();
    await expect(page.getByTestId('quiz-next')).toBeDisabled();
  });
});

test.describe('Bandingkan tema', () => {
  test('pilih tiga tema, bar muncul, tabel bisa dibagikan dan bertahan', async ({ page }) => {
    await openCatalog(page);

    for (const slug of THEMES) {
      await page.getByTestId(`compare-${slug}`).first().click();
      await expect(page.getByTestId(`compare-${slug}`).first()).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }

    const bar = page.getByTestId('compare-bar');
    await expect(bar).toBeVisible();
    await expect(page.getByTestId('compare-bar-count')).toContainText('3');
    await page.getByTestId('compare-bar-open').click();

    await expect(page).toHaveURL(/\/design\/bandingkan\?banding=/);
    await expect(page.getByTestId('compare-table')).toBeVisible();
    for (const slug of THEMES) {
      await expect(page.getByTestId(`compare-column-${slug}`)).toBeVisible();
    }
    await expect(page.getByTestId(`compare-price-${THEMES[0]}`)).not.toBeEmpty();

    // URL bisa dibagikan: muat ulang mempertahankan tabel yang sama.
    await page.reload();
    await expect(page.getByTestId(`compare-column-${THEMES[2]}`)).toBeVisible();
  });

  test('menghapus satu tema dari tabel memperbarui URL', async ({ page }) => {
    await page.goto(`/design/bandingkan?banding=${THEMES.join(',')}`);
    await expect(page.getByTestId('compare-table')).toBeVisible();

    await page.getByTestId(`compare-remove-${THEMES[0]}`).click();
    await expect(page).not.toHaveURL(new RegExp(THEMES[0]));
    await expect(page.getByTestId(`compare-column-${THEMES[0]}`)).toHaveCount(0);
    await expect(page.getByTestId(`compare-column-${THEMES[1]}`)).toBeVisible();
  });

  test('tanpa pilihan menampilkan keadaan kosong', async ({ page }) => {
    await page.goto('/design/bandingkan');
    await expect(page.getByTestId('compare-empty')).toBeVisible();
  });
});

test.describe('Favorit tema', () => {
  test('favorit tersimpan di peramban dan dipakai filter katalog', async ({ page }) => {
    await openCatalog(page);

    await page.getByTestId('favorite-minimal-mono').first().click();
    await expect(page.getByTestId('favorite-minimal-mono').first()).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByTestId('catalog-favorites-toggle').click();
    await expect(page).toHaveURL(/favorit=1/);
    await expect(page.getByTestId('design-grid')).toBeVisible();
    await expect(page.getByTestId('design-card-minimal-mono')).toBeVisible();
    await expect(page.getByTestId('design-card-rose-garden')).toHaveCount(0);

    // Bertahan setelah muat ulang.
    await page.reload();
    await expect(page.getByTestId('design-card-minimal-mono')).toBeVisible();
    await expect(page.getByTestId('favorite-minimal-mono').first()).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Hapus favorit → keadaan kosong yang jelas.
    await page.getByTestId('favorite-minimal-mono').first().click();
    await expect(page.getByTestId('catalog-favorites-empty')).toBeVisible();
  });
});
