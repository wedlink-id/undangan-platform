import { expect, test, type Page } from '@playwright/test';

const LARAS_ID = '55555555-5555-4555-8555-555555555555';
const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const CLIENT2 = { email: 'client2@undangan.test', password: 'Rahasia123!' };

/** Panel pratinjau desktop muncul setelah hidrasi; tunggu sebentar. */
async function waitForPreview(page: Page) {
  await page
    .locator('[data-testid="preview-frame"]')
    .first()
    .waitFor({ state: 'attached', timeout: 10_000 })
    .catch(() => undefined);
}

async function login(page: Page, credentials: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(credentials.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

test.describe('Daftar & kerangka dashboard', () => {
  test('daftar undangan + tombol buat undangan', async ({ page }) => {
    await login(page, CLIENT);
    await expect(page.getByRole('heading', { name: 'Undangan saya' })).toBeVisible();
    await expect(page.getByTestId('create-invitation')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Kelola' }).first()).toBeVisible();
  });

  test('sidebar/tab bar dan kartu-kartu dasbor tampil', async ({ page }, testInfo) => {
    await login(page, CLIENT);
    await page.goto(`/configuration/${LARAS_ID}`);

    await expect(page.getByTestId('welcome-card')).toContainText('Laras');
    await expect(page.getByTestId('invitation-url')).toContainText('/laras-bima');
    await expect(page.getByTestId('status-banner')).toBeVisible();
    await expect(page.getByTestId('stat-cards')).toBeVisible();
    await expect(page.getByTestId('version-card')).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '3');

    if (testInfo.project.name === 'mobile-390') {
      await expect(page.getByTestId('tab-dasbor')).toBeVisible();
      await expect(page.getByTestId('nav-dasbor')).toBeHidden();
    } else {
      await expect(page.getByTestId('nav-dasbor')).toBeVisible();
      await expect(page.getByTestId('nav-tampilan')).toBeVisible();
      await expect(page.getByTestId('nav-tamu')).toBeVisible();
      await expect(page.getByTestId('nav-pengaturan')).toBeVisible();
      await expect(page.getByTestId('tab-dasbor')).toBeHidden();

      // Pratinjau hanya di kolom kanan desktop.
      const frame = page.frameLocator('[data-testid="preview-frame"]');
      await expect(frame.getByTestId('theme-root')).toBeVisible({ timeout: 20_000 });
      await expect(frame.getByTestId('theme-root')).toHaveAttribute('data-theme', 'minimal-mono');
    }
  });

  test('pratinjau mobile dibuka layar penuh lewat tombol', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-390', 'khusus layout HP');
    await login(page, CLIENT);
    await page.goto(`/configuration/${LARAS_ID}`);
    await page.getByTestId('open-mobile-preview').click();
    await expect(page.getByTestId('mobile-preview-overlay')).toBeVisible();
    const frame = page.frameLocator('[data-testid="preview-frame"]');
    await expect(frame.getByTestId('theme-root')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Tutup' }).first().click();
    await expect(page.getByTestId('mobile-preview-overlay')).toBeHidden();
  });

  test('navigasi sidebar membuka halaman sub-dasbor', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto(`/configuration/${LARAS_ID}/appearance`);
    await expect(page.getByRole('heading', { name: 'Tampilan', exact: true })).toBeVisible();
    await page.goto(`/configuration/${LARAS_ID}/guests`);
    await expect(page.getByRole('heading', { name: 'Tamu', exact: true })).toBeVisible();
  });

  test('postMessage dari origin lain diabaikan', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto(`/configuration/${LARAS_ID}`);
    await waitForPreview(page);
    if (await page.getByTestId('preview-frame').first().isHidden()) {
      await page.getByTestId('open-mobile-preview').click();
    }
    const frame = page.frameLocator('[data-testid="preview-frame"]');
    await expect(frame.getByTestId('theme-root')).toBeVisible({ timeout: 20_000 });

    await page.evaluate(() => {
      const injected = document.createElement('iframe');
      injected.src =
        'data:text/html,<script>parent.postMessage({type:"ud:preview",version:1,content:{}},"*")</' +
        'script>';
      document.body.appendChild(injected);
    });
    await page.waitForTimeout(1200);

    // Payload dari origin "null" harus ditolak: nama pasangan tidak berubah.
    await expect(frame.getByTestId('theme-root')).toContainText('Laras');
  });
});

test.describe('Keamanan tenant', () => {
  test('client lain tidak bisa membuka dasbor undangan ini', async ({ page }) => {
    await login(page, CLIENT2);
    const response = await page.goto(`/configuration/${LARAS_ID}`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Undangan tidak ditemukan' })).toBeVisible();
  });

  test('preview hanya untuk pemilik (client lain → 404)', async ({ page }) => {
    await login(page, CLIENT2);
    const response = await page.goto(`/preview/${LARAS_ID}`);
    expect(response?.status()).toBe(404);
  });

  test('preview milik sendiri bisa dibuka dan noindex', async ({ page }) => {
    await login(page, CLIENT);
    const response = await page.goto(`/preview/${LARAS_ID}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);
    await expect(page.getByTestId('theme-root')).toBeVisible({ timeout: 20_000 });
  });
});

test.describe('Buat undangan', () => {
  test('slug terlarang & slug terpakai ditolak sebelum submit', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto('/configuration/new');
    await page.getByPlaceholder('Laras').fill('Sekar');
    await page.getByPlaceholder('Bima').fill('Damar');

    const slug = page.getByTestId('slug-input');
    await slug.fill('admin');
    await expect(page.getByTestId('slug-status')).toContainText('dipakai sistem');
    await expect(page.getByTestId('submit-invitation')).toBeDisabled();

    await slug.fill('laras-bima');
    await expect(page.getByTestId('slug-status')).toContainText('sudah dipakai', {
      timeout: 10_000,
    });
    await expect(page.getByTestId('submit-invitation')).toBeDisabled();
  });
});

test.describe.serial('Autosave & live preview', () => {
  const suffix = Date.now().toString(36).slice(-6);
  const slug = `uji-dasbor-${suffix}`;

  test('membuat undangan baru lalu membuka dasbor', async ({ page }) => {
    await login(page, CLIENT);
    await page.goto('/configuration/new');
    await page.getByPlaceholder('Laras').fill('Sekar');
    await page.getByPlaceholder('Bima').fill('Damar');
    await page.getByTestId('slug-input').fill(slug);
    await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('submit-invitation').click();

    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
    await expect(page.getByTestId('welcome-card')).toContainText('Sekar & Damar');
  });

  test('edit cepat tersimpan otomatis & preview ter-update tanpa reload', async ({
    page,
  }, testInfo) => {
    await login(page, CLIENT);
    await page.goto('/configuration');
    await page.locator('li', { hasText: slug }).getByRole('link', { name: 'Kelola' }).click();
    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
    const invitationId = new URL(page.url()).pathname.split('/').pop();
    expect(invitationId).toBeTruthy();

    const input = page.getByLabel('Nama mempelai wanita');
    await input.fill('Sekar Ayu');
    await input.blur();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    await waitForPreview(page);
    if (await page.getByTestId('preview-frame').first().isHidden()) {
      await page.getByTestId('open-mobile-preview').click();
    }
    const frame = page.frameLocator('[data-testid="preview-frame"]');
    await expect(frame.getByTestId('theme-root')).toBeVisible({ timeout: 20_000 });
    await expect(frame.getByTestId('theme-root')).toContainText('Sekar Ayu');

    if (testInfo.project.name !== 'mobile-390') {
      // Tandai window iframe → edit lagi → teks berubah, marker tetap
      // (membuktikan update lewat postMessage, bukan reload).
      const previewFrame = page.frames().find((candidate) => candidate.url().includes('/preview/'));
      await previewFrame?.evaluate(() => {
        (window as unknown as { __udMarker?: string }).__udMarker = 'awet';
      });

      await input.fill('Sekar Ayu Dua');
      await input.blur();
      await expect(frame.getByTestId('theme-root')).toContainText('Sekar Ayu Dua', {
        timeout: 15_000,
      });
      const marker = await previewFrame?.evaluate(
        () => (window as unknown as { __udMarker?: string }).__udMarker,
      );
      expect(marker).toBe('awet');
      await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
        timeout: 15_000,
      });
    }

    // Persisted: buka ulang halaman dari server.
    await page.goto(`/configuration/${invitationId}`);
    await expect(page.getByLabel('Nama mempelai wanita')).toHaveValue(
      testInfo.project.name === 'mobile-390' ? 'Sekar Ayu' : 'Sekar Ayu Dua',
    );
  });
});
