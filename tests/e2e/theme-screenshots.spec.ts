import { expect, test } from '@playwright/test';
import path from 'node:path';

/**
 * Screenshot dokumentasi tiap tema pada lebar 390px (docs/10 §B).
 * Menghasilkan: docs/screenshots/fase2-<slug>-cover.png dan -hero.png
 * Dijalankan dengan project `mobile-390`:
 *   pnpm test:e2e --project=mobile-390 tests/e2e/theme-screenshots.spec.ts
 */

const THEMES = [
  'minimal-mono',
  'rose-garden',
  'burgundy-vintage',
  'vintage-letter',
  'islami-geometric',
  'javanese-batik',
  'bali-ornament',
  'royal-gold',
  'dark-moody',
  'korean-polaroid',
  'starry-night',
  'beach-sunset',
  'rustic-wood',
] as const;
const OUT_DIR = path.join(process.cwd(), 'docs', 'screenshots');

test.describe('Screenshot tema 390px', () => {
  for (const slug of THEMES) {
    test(`screenshot ${slug}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'mobile-390', 'Screenshot hanya pada project mobile-390');

      await page.goto(
        `/dev/theme-preview?theme=${slug}&to=${encodeURIComponent('Bapak Budi Santoso')}`,
      );
      await expect(page.getByTestId('cover-layer')).toBeVisible();
      await page.waitForTimeout(900); // ornamen/partikel settle

      await page.screenshot({
        path: path.join(OUT_DIR, `fase2-${slug}-cover.png`),
        animations: 'disabled',
      });

      await page.getByTestId('open-invitation').click({ force: true });
      await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 12_000 });
      await expect(page.getByTestId('section-hero')).toBeVisible();
      await page.waitForTimeout(700);

      await page.screenshot({
        path: path.join(OUT_DIR, `fase2-${slug}-hero.png`),
        animations: 'disabled',
      });
    });
  }
});
