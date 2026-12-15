import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const SEED_SLUG = 'laras-bima';
const SEED_DOMAIN = 'undangan-laras.test';

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

/** Pastikan tidak ada domain terpasang (tes idempoten saat dijalankan ulang). */
async function ensureNoDomain(page: Page) {
  const remove = page.getByTestId('domain-remove');
  if (await remove.isVisible().catch(() => false)) {
    await remove.click();
  }
  await expect(page.getByTestId('domain-input')).toBeVisible({ timeout: 20_000 });
}

async function invitationIdFor(page: Page, slug: string): Promise<string> {
  await page.goto('/configuration');
  const card = page
    .locator('li')
    .filter({ hasText: `/${slug}` })
    .first();
  const href = await card.locator('a[href^="/configuration/"]').first().getAttribute('href');
  const id = href?.split('/')[2] ?? '';
  expect(id).toHaveLength(36);
  return id;
}

test.describe.serial('Domain kustom (Fase 18)', () => {
  let seedId = '';

  test('Ekstra → Custom domain menampilkan status domain aktif (mock)', async ({ page }) => {
    await login(page);
    seedId = await invitationIdFor(page, SEED_SLUG);
    await page.goto(`/configuration/${seedId}?menu=extras&form=domain`);
    await expect(page.getByTestId('domain-form')).toBeVisible({ timeout: 20_000 });
    if (
      !(await page
        .getByTestId('domain-current')
        .isVisible()
        .catch(() => false))
    ) {
      // Server baru/tes diulang: pasang kembali domain seed lewat UI.
      await page.getByTestId('domain-input').fill(SEED_DOMAIN);
      await page.getByTestId('domain-save').click();
      await expect(page.getByTestId('domain-status')).toHaveAttribute('data-status', 'pending', {
        timeout: 20_000,
      });
      await page.getByTestId('domain-check').click();
    }
    await expect(page.getByTestId('domain-current')).toHaveText(SEED_DOMAIN, { timeout: 20_000 });
    await expect(page.getByTestId('domain-status')).toHaveAttribute('data-status', 'active');
    // Instruksi DNS lengkap dan bisa disalin.
    await expect(page.getByTestId('dns-records')).toContainText('76.76.21.21');
    await expect(page.getByTestId('dns-records')).toContainText('cname.vercel-dns.com');
    await expect(page.getByTestId('dns-copy-a')).toBeVisible();
    await expect(page.getByTestId('dns-copy-cname')).toBeVisible();
  });

  test('Cek ulang memakai adapter mock dan status tetap SSL aktif', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${seedId}?menu=extras&form=domain`);
    await page.getByTestId('domain-check').click();
    await expect(page.getByTestId('domain-message')).toContainText('Domain aktif dan SSL', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('domain-status')).toHaveAttribute('data-status', 'active');
  });

  test('validasi server: IP, skema, dan domain platform ditolak', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${seedId}?menu=extras&form=domain`);
    await ensureNoDomain(page);

    const attempt = async (value: string, expected: string) => {
      await page.getByTestId('domain-input').fill(value);
      await page.getByTestId('domain-save').click();
      await expect(page.getByTestId('domain-message')).toContainText(expected, {
        timeout: 20_000,
      });
    };

    await attempt('https://undangan-namakami.com', 'tanpa http');
    await attempt('76.76.21.21', 'Alamat IP');
    await attempt('localhost', 'localhost');
    await attempt('demo.undangan.test', 'Domain platform');
  });

  test('pasang domain baru → menunggu DNS, lalu Cek ulang → SSL aktif', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${seedId}?menu=extras&form=domain`);
    await page.getByTestId('domain-input').fill('undangan-baru.test');
    await page.getByTestId('domain-save').click();

    await expect(page.getByTestId('domain-current')).toHaveText('undangan-baru.test', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('domain-status')).toHaveAttribute('data-status', 'pending');

    await page.getByTestId('domain-check').click();
    await expect(page.getByTestId('domain-status')).toHaveAttribute('data-status', 'active', {
      timeout: 20_000,
    });
  });

  test('canonical memakai domain kustom yang aktif', async ({ page }) => {
    const response = await page.request.get(`/${SEED_SLUG}`);
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain(`https://undangan-baru.test/${SEED_SLUG}`);
    expect(body).toContain('undangan-baru.test');
  });

  test('middleware: host domain aktif merender undangan, host asing 404 netral', async ({
    page,
  }) => {
    const known = await page.request.get('/', {
      headers: { 'x-forwarded-host': 'undangan-baru.test' },
    });
    expect(known.status()).toBe(200);
    const html = await known.text();
    expect(html).toContain('data-testid="theme-root"');

    const unknown = await page.request.get('/', {
      headers: { 'x-forwarded-host': 'domain-tidak-dikenal.test' },
    });
    expect(unknown.status()).toBe(404);
    const unknownHtml = await unknown.text();
    expect(unknownHtml).toContain('Undangan tidak ditemukan');
    // Tidak ada isi undangan yang bocor di 404.
    expect(unknownHtml).not.toContain('Laras');
  });

  test('domain dilepas: host tidak lagi memetakan, undangan tetap di domain utama', async ({
    page,
  }) => {
    await login(page);
    await page.goto(`/configuration/${seedId}?menu=extras&form=domain`);
    await ensureNoDomain(page);

    const viaDomain = await page.request.get('/', {
      headers: { 'x-forwarded-host': 'undangan-baru.test' },
    });
    expect(viaDomain.status()).toBe(404);

    const viaMain = await page.request.get(`/${SEED_SLUG}`);
    expect(viaMain.status()).toBe(200);
  });

  test('paket Basic melihat penjelasan, bukan form domain', async ({ page }) => {
    await login(page);
    const basicId = await invitationIdFor(page, 'tema-uji');
    await page.goto(`/configuration/${basicId}?menu=extras&form=domain`);
    await expect(page.getByTestId('domain-locked')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('domain-form')).toHaveCount(0);
  });
});
