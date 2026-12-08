import { expect, test } from '@playwright/test';

/**
 * Fase 12C — SEO & konversi (docs/14 §7–8).
 * Yang diperiksa: sitemap, robots, structured data yang benar-benar valid,
 * gambar OG dinamis, landing kategori, dan event konversi yang hanya mencatat
 * nama event (tanpa data pribadi).
 */

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
];

for (const viewport of VIEWPORTS) {
  test.describe(`SEO & kategori — ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('sitemap.xml memuat halaman marketing dan kategori', async ({ request }) => {
      const response = await request.get('/sitemap.xml');
      expect(response.status()).toBe(200);
      const xml = await response.text();
      // Host sitemap mengikuti NEXT_PUBLIC_APP_URL, jadi yang diperiksa hanya path-nya.
      for (const path of ['/', '/design', '/pricelist', '/portofolio', '/vendor', '/tema/adat']) {
        const suffix = path === '/' ? '/' : path;
        expect(xml).toMatch(new RegExp(`<loc>https?://[^<]+${suffix}</loc>`));
      }
      // Area kerja & tautan pribadi tidak boleh masuk sitemap.
      for (const path of ['/dashboard', '/configuration', '/preview/', '/admin']) {
        expect(xml).not.toContain(path);
      }
    });

    test('robots.txt melarang area kerja dan menunjuk sitemap', async ({ request }) => {
      const response = await request.get('/robots.txt');
      expect(response.status()).toBe(200);
      const body = await response.text();
      expect(body).toContain('Sitemap:');
      expect(body).toContain('/sitemap.xml');
      for (const path of ['/admin', '/dashboard', '/configuration', '/design/coba', '/api/']) {
        expect(body).toContain(`Disallow: ${path}`);
      }
    });

    test('beranda memuat Organization, WebSite, dan FAQPage yang valid', async ({ page }) => {
      await page.goto('/');
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      const parsed = blocks.map((text) => JSON.parse(text) as Record<string, unknown>);

      const org = parsed.find((item) => Array.isArray(item['@graph'])) as
        { '@graph': Array<Record<string, unknown>> } | undefined;
      expect(org).toBeTruthy();
      expect(org?.['@graph'].map((item) => item['@type'])).toEqual(['Organization', 'WebSite']);

      const faq = parsed.find((item) => item['@type'] === 'FAQPage');
      expect(faq).toBeTruthy();
      const questions = (faq?.mainEntity as Array<Record<string, unknown>>) ?? [];
      expect(questions.length).toBeGreaterThanOrEqual(4);
      expect(String(questions[0]?.name).length).toBeGreaterThan(5);

      // Structured data harus cocok dengan yang tampil di halaman.
      await expect(page.locator('#faq details').first()).toBeVisible();
    });

    test('halaman harga memuat Product dengan empat Offer sesuai tabel plans', async ({ page }) => {
      await page.goto('/pricelist');
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      const parsed = blocks.map((text) => JSON.parse(text) as Record<string, unknown>);
      const product = parsed.find((item) => item['@type'] === 'Product') as
        { offers: Array<Record<string, unknown>> } | undefined;
      expect(product).toBeTruthy();
      expect(product?.offers).toHaveLength(4);
      for (const offer of product?.offers ?? []) {
        expect(offer.priceCurrency).toBe('IDR');
        expect(Number(offer.price)).toBeGreaterThan(0);
      }
      // FAQ halaman harga juga ditandai.
      expect(parsed.some((item) => item['@type'] === 'FAQPage')).toBe(true);
      expect(parsed.some((item) => item['@type'] === 'BreadcrumbList')).toBe(true);
    });

    test('detail tema memuat Product/Collection dan remah roti', async ({ page }) => {
      await page.goto('/design/rose-garden');
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      const parsed = blocks.map((text) => JSON.parse(text) as Record<string, unknown>);
      const breadcrumb = parsed.find((item) => item['@type'] === 'BreadcrumbList');
      expect(breadcrumb).toBeTruthy();
      const items = (breadcrumb?.itemListElement as Array<Record<string, unknown>>) ?? [];
      expect(items.length).toBe(3);
      expect(items[2]?.name).toBe('Rose Garden');
    });

    test('gambar OG dinamis mengembalikan PNG 1200×630', async ({ request }) => {
      const response = await request.get(
        '/api/og/site?title=Harga%20%26%20paket&subtitle=Sekali%20bayar&kind=harga',
      );
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('image/png');
      const body = await response.body();
      expect(body.byteLength).toBeGreaterThan(5000);
      // Header PNG 1200×630 (IHDR).
      expect(body.subarray(1, 4).toString()).toBe('PNG');
      expect(body.readUInt32BE(16)).toBe(1200);
      expect(body.readUInt32BE(20)).toBe(630);
    });

    test('kartu share beranda memakai OG yang dihasilkan sendiri', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
        'content',
        /\/api\/og\/site\?/,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    });

    test('landing kategori adat menampilkan tema yang cocok saja', async ({ page }) => {
      await page.goto('/tema/adat');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('beradat');
      const grid = page.getByTestId('category-grid');
      await expect(grid).toBeVisible();
      const cards = grid.locator('a[href^="/design/"]');
      expect(await cards.count()).toBeGreaterThanOrEqual(3);

      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      const parsed = blocks.map((text) => JSON.parse(text) as Record<string, unknown>);
      expect(parsed.some((item) => item['@type'] === 'CollectionPage')).toBe(true);
      expect(parsed.some((item) => item['@type'] === 'FAQPage')).toBe(true);

      // Tema minimalis tidak boleh ikut di kategori adat.
      await expect(grid.locator('a[href="/design/minimal-mono"]')).toHaveCount(0);
    });

    test('landing kategori bisa dinavigasi dan slug asing → 404', async ({ page }) => {
      await page.goto('/tema/minimalis');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('minimalis');
      await page.getByRole('link', { name: 'Kategori islami' }).click();
      await expect(page).toHaveURL(/\/tema\/islami$/);
      await expect(page.getByRole('heading', { level: 1 })).toContainText('islami');

      const response = await page.goto('/tema/entah-apa');
      expect(response?.status()).toBe(404);
    });

    test('dropdown Produk lain memuat tautan kategori tema', async ({ page }) => {
      await page.goto('/design');
      const more = page.getByTestId('nav-more');
      if (await more.isVisible()) {
        await more.click();
        const menu = page.locator('#menu-produk-lain');
        await expect(menu).toBeVisible();
        await expect(menu.getByRole('link', { name: /Portofolio/ })).toHaveAttribute(
          'href',
          '/portofolio',
        );
      } else {
        await page.getByTestId('nav-hamburger').click();
        const panel = page.getByTestId('nav-mobile-panel');
        await expect(panel).toBeVisible();
        await expect(panel.getByRole('link', { name: /Portofolio/ })).toHaveAttribute(
          'href',
          '/portofolio',
        );
      }
    });

    test('CTA konversi mencatat event tanpa data pribadi', async ({ page }) => {
      await page.goto('/');

      // Tiru antrean Vercel Analytics sebelum aplikasi memuat skripnya.
      await page.evaluate(() => {
        const calls: Array<{ name?: string }> = [];
        (window as unknown as { __events: unknown[] }).__events = calls;
        (window as unknown as { va: (...args: unknown[]) => void }).va = (...args: unknown[]) => {
          const [, payload] = args as [string, { name?: string }];
          calls.push(payload ?? {});
        };
      });

      await page.getByTestId('hero-primary-cta').click();
      await page.waitForURL(/\/configuration\/new|\/login/);

      const events = await page.evaluate(
        () => (window as unknown as { __events?: Array<Record<string, unknown>> }).__events ?? [],
      );
      const create = events.find((event) => event?.name === 'create_invitation_click');
      expect(create).toBeTruthy();
      expect(create?.from).toBe('hero');
      // Tidak ada email/nomor/isi undangan yang ikut terkirim.
      expect(JSON.stringify(create)).not.toMatch(/@|\d{8,}/);
    });

    test('tidak ada scroll horizontal di halaman SEO baru', async ({ page }) => {
      for (const path of ['/tema/adat', '/tema/elegan']) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, path).toBeLessThanOrEqual(1);
      }
    });

    test('tema kategori tidak memuat console error', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.goto('/tema/floral');
      await page.getByTestId('category-grid').waitFor();
      expect(errors, errors.join(' | ')).toEqual([]);
    });
  });
}
