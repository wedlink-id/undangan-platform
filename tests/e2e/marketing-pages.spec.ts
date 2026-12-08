import { expect, test, type Page } from '@playwright/test';

const ADMIN = { email: 'superadmin@undangan.test', password: 'Rahasia123!' };

/** Halaman yang harus ada di Fase 12B (docs/14 §1). */
const PAGES = [
  { path: '/portofolio', heading: 'Portofolio' },
  { path: '/portofolio/preview/rose-garden', heading: 'Rose Garden' },
  { path: '/testimoni', heading: 'Cerita dari yang' },
  { path: '/buku-tamu-digital', heading: 'Meja penerima tamu' },
  { path: '/reveal-date', heading: 'Umumkan tanggal' },
  { path: '/vendor', heading: 'Jual undangan' },
  { path: '/syarat', heading: 'Syarat' },
  { path: '/privasi', heading: 'Kebijakan' },
  { path: '/kontak', heading: 'Bicara langsung' },
] as const;

async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(ADMIN.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.waitForURL((url) => url.pathname.startsWith('/configuration'));
}

test.describe('Website marketing — halaman 12B', () => {
  for (const item of PAGES) {
    test(`${item.path} tampil lengkap`, async ({ page }) => {
      const response = await page.goto(item.path);
      expect(response?.status()).toBe(200);
      await expect(page.getByTestId('site-header')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toContainText(item.heading);
      await expect(page.getByTestId('site-footer')).toBeVisible();
    });
  }

  test('navigasi menuju halaman baru tanpa 404', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await expect(
      page.getByTestId('site-header').getByRole('link', { name: 'Buku Tamu' }),
    ).toHaveAttribute('href', '/buku-tamu-digital');

    // Produk lain ▾ memuat portofolio, testimoni, dan Reveal Date.
    await page.getByTestId('nav-more').click();
    for (const label of ['Portofolio', 'Testimoni', 'Reveal Date']) {
      await expect(
        page.locator('#menu-produk-lain').getByRole('link', { name: label }),
      ).toBeVisible();
    }
    await page.locator('#menu-produk-lain').getByRole('link', { name: 'Portofolio' }).click();
    await page.waitForURL(/\/portofolio$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Portofolio');

    // Footer: legal & kontak sudah jadi halaman sendiri.
    for (const [label, href] of [
      ['Syarat & ketentuan', '/syarat'],
      ['Kebijakan privasi', '/privasi'],
      ['Kontak', '/kontak'],
    ] as const) {
      await expect(page.locator('footer').getByRole('link', { name: label })).toHaveAttribute(
        'href',
        href,
      );
    }
  });

  test.describe('Portofolio', () => {
    test('grid berisi contoh undangan dengan label jelas', async ({ page }) => {
      await page.goto('/portofolio');
      const cards = page.locator('[data-testid^="portfolio-card-"]');
      expect(await cards.count()).toBeGreaterThanOrEqual(12);
      await expect(cards.first()).toContainText('Contoh undangan');
      await expect(page.getByTestId('portfolio-count')).toContainText('contoh ditampilkan');
      // Setiap kartu membuka pratinjau.
      await expect(cards.first().getByRole('link').first()).toHaveAttribute(
        'href',
        /\/portofolio\/preview\//,
      );
    });

    test('filter kategori menyaring kartu dan bisa dibagikan', async ({ page }) => {
      await page.goto('/portofolio');
      const total = await page.locator('[data-testid^="portfolio-card-"]').count();
      await page.getByTestId('portfolio-filter-adat').click();
      await page.waitForURL(/kategori=adat/);
      const filtered = await page.locator('[data-testid^="portfolio-card-"]').count();
      expect(filtered).toBeGreaterThan(0);
      expect(filtered).toBeLessThan(total);

      // URL filter dapat dibuka ulang.
      await page.goto(page.url());
      await expect(page.getByTestId('portfolio-filter-adat')).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    test('filter tanpa hasil menampilkan ajakan kembali', async ({ page }) => {
      await page.goto('/portofolio?kategori=tidak-ada');
      await expect(page.getByText('Belum ada contoh dengan filter itu')).toBeVisible();
      await page.getByRole('link', { name: 'Kembali ke semua' }).click();
      await expect(page.locator('[data-testid^="portfolio-card-"]').first()).toBeVisible();
    });

    test('pratinjau menampilkan undangan di bingkai ponsel', async ({ page }) => {
      await page.goto('/portofolio/preview/rose-garden');
      await expect(page.getByTestId('portfolio-preview-frame')).toBeVisible();
      const themeRoot = page.getByTestId('theme-root');
      await expect(themeRoot).toBeVisible({ timeout: 20_000 });
      await expect(themeRoot).toHaveAttribute('data-theme', 'rose-garden');
      await expect(page.getByText('Contoh undangan').first()).toBeVisible();
      // Pratinjau tidak diindeks mesin pencari.
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);
    });

    test('kode pratinjau tak dikenal → 404', async ({ page }) => {
      const response = await page.goto('/portofolio/preview/tema-tidak-ada');
      expect(response?.status()).toBe(404);
    });
  });

  test.describe('Testimoni & moderasi', () => {
    test('form mengirim ulasan dan menyatakan menunggu moderasi', async ({ page }) => {
      await page.goto('/testimoni');
      const unique = `Suka sekali ${Date.now().toString(36)}`;
      await page.locator('#review-name').fill(`Pengulas ${unique.slice(-4)}`);
      await page
        .locator('#review-quote')
        .fill('Undangannya ringan dibuka di HP lama saya dan tamu mudah menemukan lokasi acara.');
      await page.getByTestId('review-submit').click();
      await expect(page.getByTestId('review-success')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('review-success')).toContainText('antrean pemeriksaan');
    });

    test('ulasan pendek ditolak validasi', async ({ page }) => {
      await page.goto('/testimoni');
      await page.locator('#review-name').fill('Ani');
      await page.locator('#review-quote').fill('bagus');
      await page.getByTestId('review-submit').click();
      await expect(page.getByText('Tulis minimal 20 karakter')).toBeVisible();
      await expect(page.getByTestId('review-success')).toHaveCount(0);
    });

    test('admin menyetujui ulasan → tampil di /testimoni', async ({ page }) => {
      // Kirim satu ulasan baru lebih dulu.
      await page.goto('/testimoni');
      const name = `Rani ${Date.now().toString(36).slice(-4)}`;
      await page.locator('#review-name').fill(name);
      await page
        .locator('#review-quote')
        .fill(
          'Proses membuat undangan cepat, tampilannya rapi, dan tamu tidak bingung membuka tautannya.',
        );
      await page.getByTestId('review-submit').click();
      await expect(page.getByTestId('review-success')).toBeVisible({ timeout: 10_000 });

      // Moderasi di panel admin.
      await login(page, ADMIN.email);
      await page.goto('/admin/ulasan');
      const list = page.getByTestId('admin-reviews-list');
      await expect(list).toBeVisible();
      await expect(list).toContainText(name);
      await page.locator('[data-testid^="approve-"]').first().click();
      await expect(list).toContainText('Tayang', { timeout: 10_000 });

      // Tayang di halaman testimoni.
      await page.goto('/testimoni');
      await expect(page.getByTestId('reviews-list')).toContainText(name);
    });
  });

  test.describe('Vendor', () => {
    test('kalkulator menghitung modal, untung, dan 12 bulan', async ({ page }) => {
      await page.goto('/vendor');
      const calculator = page.getByTestId('profit-calculator');
      await expect(calculator).toBeVisible();
      await expect(page.getByTestId('calc-modal')).toContainText('Rp');
      await expect(page.getByTestId('calc-month1')).toContainText('Rp');
      await expect(page.getByTestId('calc-year1')).toContainText('Rp');

      // Menambah jumlah klien menaikkan keuntungan bulan pertama.
      const before = await page.getByTestId('calc-month1').innerText();
      await page.getByTestId('calc-clients').fill('30');
      await expect(page.getByTestId('calc-month1')).not.toHaveText(before);

      // Pembayaran online menambah biaya admin → modal naik.
      const modalManual = await page.getByTestId('calc-modal').innerText();
      await page.getByTestId('calc-mode-online').click();
      await expect(page.getByTestId('calc-modal')).not.toHaveText(modalManual);
      await expect(page.getByTestId('calc-mode-online')).toHaveAttribute('aria-pressed', 'true');
    });

    test('tabel level & poin memakai konfigurasi', async ({ page }) => {
      await page.goto('/vendor');
      const table = page.locator('table').first();
      for (const level of ['Bronze', 'Silver', 'Gold', 'Platinum']) {
        await expect(table).toContainText(level);
      }
      await expect(page.getByText('Poin reward').first()).toBeVisible();
      await expect(page.getByTestId('vendor-cta')).toHaveAttribute('href', /wa\.me/);
    });
  });

  test('buku tamu & reveal date menyatakan status segera hadir', async ({ page }) => {
    await page.goto('/buku-tamu-digital');
    await expect(page.getByTestId('guestbook-flow').locator('li')).toHaveCount(5);
    await expect(page.getByText('Segera hadir').first()).toBeVisible();

    await page.goto('/reveal-date');
    await expect(page.getByTestId('reveal-steps').locator('li')).toHaveCount(3);
    await expect(page.getByTestId('reveal-interest')).toHaveAttribute('href', /wa\.me|whatsapp/);
  });

  test('halaman legal memuat bagian yang bisa ditautkan', async ({ page }) => {
    await page.goto('/syarat');
    await expect(page.locator('#pembayaran')).toContainText(/biaya administrasi/i);
    await expect(page.locator('#pembatalan')).toBeVisible();

    await page.goto('/privasi');
    await expect(page.locator('#pribadi')).toContainText('noindex');
    await expect(page.locator('#hak')).toBeVisible();
  });

  test('kontak menyediakan empat topik WhatsApp', async ({ page }) => {
    await page.goto('/kontak');
    for (const topic of ['pesanan', 'teknis', 'vendor', 'data']) {
      await expect(page.getByTestId(`contact-${topic}`)).toHaveAttribute('href', /wa\.me/);
    }
  });

  test('halaman baru tidak menimbulkan scroll horizontal di 360/390/430', async ({ page }) => {
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      for (const item of PAGES) {
        await page.goto(item.path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${item.path} @ ${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });
});
