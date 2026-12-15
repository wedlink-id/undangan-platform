import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function createInvitation(page: Page, slug: string, theme = 'royal-gold'): Promise<string> {
  await page.goto('/configuration/new');
  await page.getByTestId(`theme-option-${theme}`).click();
  await page.getByPlaceholder('Laras').fill('Sinta');
  await page.getByPlaceholder('Bima').fill('Rama');
  await page.getByTestId('slug-input').fill(slug);
  await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
  await page.getByTestId('submit-invitation').click();
  await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop() ?? '';
}

test.describe.serial('Bilingual ID/EN (Fase 17)', () => {
  const suffix = Date.now().toString(36).slice(-6);
  const slug = `en-${suffix}`;
  const lockedSlug = `en-free-${suffix}`;
  let luxuryId = '';

  test('menyiapkan undangan Luxury dengan nama mempelai', async ({ page }) => {
    await login(page);
    luxuryId = await createInvitation(page, slug);
    await page.goto(`/configuration/${luxuryId}/content`);
    await page.getByTestId('content-tab-couple').click();
    await page.locator('#groom-name').fill('Rama');
    await page.locator('#bride-name').fill('Sinta');
    // Autosave: muat ulang sampai nilai tersimpan di server.
    await expect
      .poll(
        async () => {
          // Beri kesempatan autosave (debounce) selesai sebelum memuat ulang.
          await page.waitForTimeout(1500);
          await page.reload();
          await page.getByTestId('content-tab-couple').click();
          return page.locator('#groom-name').inputValue();
        },
        { timeout: 25_000 },
      )
      .toBe('Rama');
  });

  test('editor: tab English (EN) tersedia untuk paket Eksklusif ke atas', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${luxuryId}/content`);
    await page.getByTestId('content-tab-english').click();
    await expect(page.getByTestId('english-form')).toBeVisible();
    await expect(page.getByTestId('bilingual-locked')).toHaveCount(0);
  });

  test('isi field EN; terjemahan otomatis nonaktif tanpa kunci', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${luxuryId}/content`);
    await page.getByTestId('content-tab-english').click();
    await page.getByTestId('en-groom-name').fill('Rama (EN)');
    await page.getByTestId('en-quote-text').fill('English quote');

    // Adapter tanpa TRANSLATE_PROVIDER/kunci → pesan jelas, tanpa panggilan luar.
    await page.getByTestId('translate-all').click();
    await expect(page.getByTestId('translate-message')).toContainText('belum aktif', {
      timeout: 15_000,
    });
    // Isian manual tidak tertimpa.
    await expect(page.getByTestId('en-groom-name')).toHaveValue('Rama (EN)');

    await expect
      .poll(
        async () => {
          // Beri kesempatan autosave (debounce) selesai sebelum memuat ulang.
          await page.waitForTimeout(1500);
          await page.reload();
          await page.getByTestId('content-tab-english').click();
          return page.getByTestId('en-groom-name').inputValue();
        },
        { timeout: 25_000 },
      )
      .toBe('Rama (EN)');
  });

  test('undangan berbahasa EN memakai field EN, yang kosong fallback Indonesia', async ({
    page,
  }) => {
    await login(page);
    await page.goto(`/configuration/${luxuryId}?menu=settings&form=bahasa`);
    await page.getByTestId('language-en').click();
    await expect(page.getByTestId('language-form')).toContainText('tersimpan', {
      timeout: 20_000,
    });

    // Pratinjau memakai renderer yang sama dengan halaman publik.
    const response = await page.goto(`/preview/${luxuryId}`);
    expect(response?.status()).toBe(200);
    const html = (await page.content()).replace(/<[^>]+>/g, ' ');
    // Nama pria punya versi EN → tampil EN; nama wanita tidak → tetap Indonesia.
    expect(html).toContain('Rama (EN)');
    expect(html).toContain('Sinta');
  });

  test('metadata & OG membawa locale bahasa undangan', async ({ page }) => {
    const response = await page.request.get('/laras-bima');
    const body = await response.text();
    expect(body).toContain('og:locale');
    expect(body).toContain('id_ID');
    expect(body).toContain('content-language');
    // OG image tetap tersedia untuk pratinjau WhatsApp.
    expect(body).toContain('/api/og?slug=');
  });

  test('paket di bawah Eksklusif melihat penjelasan, bukan form EN', async ({ page }) => {
    await login(page);
    const basicId = await createInvitation(page, lockedSlug, 'minimal-mono');
    await page.goto(`/configuration/${basicId}/content`);
    await page.getByTestId('content-tab-english').click();
    await expect(page.getByTestId('bilingual-locked')).toBeVisible();
  });
});
