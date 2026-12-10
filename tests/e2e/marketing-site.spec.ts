import { expect, test, type Page } from '@playwright/test';

/** Section beranda yang wajib ada (docs/14 §2). Studio & testimoni tidak
 *  dirender karena belum dibangun / belum ada ulasan nyata. */
const HOME_SECTIONS = [
  'hero-title',
  'stats-title',
  'marquee-title',
  'showcase-title',
  'featured-title',
  'distribute-title',
  'dashboard-title',
  'guestbook-title',
  'pricing-title',
  'beyond-title',
  'faq-title',
  'closing-title',
] as const;

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByTestId('site-header')).toBeVisible();
}

test.describe('Website marketing (Fase 12A)', () => {
  test('navbar: tautan utama, CTA, dan dropdown Produk lain', async ({ page }) => {
    // Menu lengkap hanya tampil di layar lebar; di HP ada hamburger.
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, '/');
    const nav = page.getByTestId('site-header');
    for (const label of ['Beranda', 'Desain', 'Harga', 'Vendor', 'Masuk']) {
      await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    await expect(page.getByTestId('nav-create')).toBeVisible();
    await expect(page.getByTestId('site-logo')).toBeVisible();

    // Dropdown: buka dengan klik, tutup dengan Esc.
    await page.getByTestId('nav-more').click();
    await expect(page.getByTestId('nav-more')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu-produk-lain')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('nav-more')).toHaveAttribute('aria-expanded', 'false');

    // Keyboard: Enter pada tombol membuka menu.
    await page.getByTestId('nav-more').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#menu-produk-lain')).toBeVisible();
  });

  test('tautan navbar tidak berujung 404', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, '/');
    const nav = page.getByTestId('site-header');
    for (const href of ['/design', '/pricelist', '/vendor']) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
      await expect(page.getByTestId('site-header')).toBeVisible();
      await page.goto('/');
    }
    // Tautan Buku Tamu kini punya halaman sendiri (Fase 12B).
    await expect(nav.getByRole('link', { name: 'Buku Tamu' })).toHaveAttribute(
      'href',
      '/buku-tamu-digital',
    );
  });

  test('navbar mobile: hamburger membuka panel, CTA tetap terlihat', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    await expect(page.getByTestId('nav-create')).toBeVisible();
    await expect(page.getByTestId('nav-mobile-panel')).toHaveCount(0);

    await page.getByTestId('nav-hamburger').click();
    const panel = page.getByTestId('nav-mobile-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Beranda' })).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Desain' })).toBeVisible();

    await page.getByTestId('nav-hamburger').click();
    await expect(panel).toHaveCount(0);
  });

  test('beranda memuat section sesuai urutan docs/14', async ({ page }) => {
    await open(page, '/');
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll('main section')].map(
        (section) => section.getAttribute('aria-labelledby') ?? section.id,
      ),
    );
    const positions = HOME_SECTIONS.map((id) => ids.indexOf(id));
    expect(positions.every((index) => index >= 0)).toBe(true);
    // Urutan harus menaik sesuai dokumen.
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  test('hero: judul, dua CTA, tiga pilar, dan tautan mockup tema', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Undangan');
    await expect(page.getByTestId('hero-primary-cta')).toHaveAttribute(
      'href',
      '/configuration/new',
    );
    await expect(page.getByTestId('hero-secondary-cta')).toHaveAttribute('href', '/design');
    await expect(page.getByTestId('hero-mockup-link')).toHaveAttribute('href', /\/design\/coba\//);
    await expect(page.locator('text=Undangan').first()).toBeVisible();
  });

  test('hero: demo nama mengubah overlay cover dan membawa nama ke onboarding', async ({
    page,
  }) => {
    await open(page, '/');

    // Sebelum mengetik: contoh nama bawaan tema.
    const preview = page.getByTestId('hero-name-preview');
    await expect(preview).toContainText('Laras');

    // Ketik nama → overlay cover ikut berubah.
    await page.getByTestId('hero-name-bride').fill('Ani');
    await page.getByTestId('hero-name-groom').fill('Joko');
    await expect(preview).toContainText('Ani');
    await expect(preview).toContainText('Joko');

    // CTA membawa nama lewat `?nama=` ke form onboarding tema aktif.
    const cta = page.getByTestId('hero-continue-cta');
    await expect(cta).toHaveAttribute('href', /\/design\/buat\/[^?]+\?nama=/);
    await cta.click();
    await expect(page.getByTestId('onboarding-form')).toBeVisible();
    await expect(page.locator('input[name="coupleName"]')).toHaveValue('Ani & Joko');
  });

  test('hero: rotasi tema otomatis berhenti saat pengguna memilih manual', async ({ page }) => {
    await open(page, '/');
    const buttons = page.locator('[data-testid^="hero-theme-switch-"]');
    // Minimal dua tema agar tombol pilih ada.
    if ((await buttons.count()) < 2) test.skip();

    // Pilih tema kedua secara manual → aria-pressed pindah dan tetap stabil.
    await buttons.nth(1).click();
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
    // Tetap terpilih setelah jeda singkat (rotasi otomatis dijeda).
    await page.waitForTimeout(1500);
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
  });

  test('angka bukti sosial berasal dari data nyata (katalog & paket)', async ({ page }) => {
    await open(page, '/');
    const stats = page.getByTestId('stats-grid');
    await expect(stats).toBeVisible();
    const themes = await page.getByTestId('stat-themes').innerText();
    const templates = await page.getByTestId('stat-templates').innerText();
    expect(Number(themes)).toBeGreaterThan(0);
    expect(Number(templates)).toBeGreaterThanOrEqual(Number(themes));
    // Angka pemakaian hanya muncul bila melewati ambang data nyata.
    const invitations = page.getByTestId('stat-invitations');
    if ((await invitations.count()) > 0) {
      expect(Number(await invitations.innerText())).toBeGreaterThanOrEqual(100);
    }
  });

  test('marquee, slider demo, dan katalog unggulan memakai aset sendiri', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByTestId('portfolio-marquee')).toBeVisible();
    await expect(page.getByTestId('showcase-slider')).toBeVisible();

    const sliderImages = page.getByTestId('showcase-slider').locator('img');
    expect(await sliderImages.count()).toBeGreaterThan(0);
    const src = await sliderImages.first().getAttribute('src');
    // next/image membungkus src di optimizer → bandingkan URL setelah decode.
    expect(decodeURIComponent(src ?? '')).toContain('/themes/');

    // Tombol pratinjau membuka tab baru (target=_blank).
    const openLink = page.locator('[data-testid^="showcase-open-"]').first();
    await expect(openLink).toHaveAttribute('target', '_blank');

    const grid = page.getByTestId('featured-grid');
    await expect(grid.locator('article')).toHaveCount(4);
    await expect(page.locator('[data-testid^="featured-try-"]').first()).toHaveAttribute(
      'href',
      /\/design\/coba\//,
    );
  });

  test('tab katalog unggulan menyaring tema', async ({ page }) => {
    await open(page, '/');
    const grid = page.getByTestId('featured-grid');
    const before = await grid.locator('article').count();
    await page.getByTestId('featured-tab-adat').click();
    await expect(page.getByTestId('featured-tab-adat')).toHaveAttribute('aria-selected', 'true');
    await expect(grid.locator('article').first()).toBeVisible();
    expect(await grid.locator('article').count()).toBeLessThanOrEqual(before);
    await page.getByTestId('featured-tab-semua').click();
    await expect(page.getByTestId('featured-tab-semua')).toHaveAttribute('aria-selected', 'true');
  });

  test('section sebar ke tamu: lima fitur dengan badge paket', async ({ page }) => {
    await open(page, '/');
    const section = page.locator('section[aria-labelledby="distribute-title"]');
    await expect(section).toBeVisible();
    await expect(page.getByTestId('distribute-features').locator('li')).toHaveCount(5);
    await expect(page.getByTestId('guest-list-mockup')).toBeVisible();
  });

  test('section dasbor: sembilan poin fitur', async ({ page }) => {
    await open(page, '/');
    const points = page.getByTestId('dashboard-points').locator('li');
    await expect(points).toHaveCount(9);
  });

  test('buku tamu digital: lima langkah dan tanda segera hadir', async ({ page }) => {
    await open(page, '/');
    const steps = page.getByTestId('guestbook-steps').locator('li');
    await expect(steps).toHaveCount(5);
    await expect(page.locator('section[aria-labelledby="guestbook-title"]')).toContainText(
      'Segera hadir',
    );
  });

  test('empat kartu harga dengan harga coret & hemat otomatis', async ({ page }) => {
    await open(page, '/');
    const grid = page.getByTestId('plan-grid');
    await expect(grid).toBeVisible();
    for (const tier of ['basic', 'premium', 'eksklusif', 'luxury']) {
      await expect(page.getByTestId(`plan-${tier}`)).toBeVisible();
      // Hemat hanya muncul bila ada harga coret yang masuk akal.
      const discount = page.getByTestId(`plan-${tier}-discount`);
      if ((await discount.count()) > 0) {
        await expect(discount).toContainText('Hemat');
      }
    }
  });

  test('modal "Lihat semua fitur" terbuka dan bisa ditutup Esc', async ({ page }) => {
    await open(page, '/');
    await page.getByTestId('plan-premium-all-features').click();
    const modal = page.getByTestId('plan-features-modal');
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('plan-features-list').locator('li')).not.toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
  });

  test('FAQ akordeon terbuka tanpa JavaScript tambahan', async ({ page }) => {
    await open(page, '/');
    const item = page.getByTestId('faq-item-0');
    await item.locator('summary').click();
    await expect(item).toHaveAttribute('open', '');
    await expect(item).toContainText('3 hari');

    // Akordeon eksklusif: membuka item lain menutup yang pertama.
    const second = page.getByTestId('faq-item-1');
    await second.locator('summary').click();
    await expect(second).toHaveAttribute('open', '');
    await expect(item).not.toHaveAttribute('open', '');
  });

  test('testimoni beranda hanya berisi ulasan yang juga tayang di /testimoni', async ({ page }) => {
    await open(page, '/');
    const grid = page.locator('[data-testid="testimonial-grid"]');
    const cards = grid.locator('article');

    // Studio drag & drop belum dibangun (P2).
    await expect(page.locator('section[aria-labelledby="studio-title"]')).toHaveCount(0);

    if ((await grid.count()) === 0) {
      // Belum ada ulasan yang disetujui → section tidak dirender.
      await expect(page.locator('section[aria-labelledby="testimonials-title"]')).toHaveCount(0);
      return;
    }

    // Ada ulasan nyata: setiap kutipan di beranda harus muncul juga di /testimoni.
    const quotes = await cards.locator('p').nth(1).allInnerTexts();
    await page.goto('/testimoni');
    for (const quote of quotes) {
      const clean = quote.replace(/[“”]/g, '').trim();
      if (clean.length === 0) continue;
      await expect(page.locator('body')).toContainText(clean.slice(0, 40));
    }
  });

  test('footer lengkap dengan kolom dan catatan privasi', async ({ page }) => {
    await open(page, '/');
    const footer = page.getByTestId('site-footer');
    for (const heading of ['Produk', 'Bantuan', 'Lainnya']) {
      await expect(footer.getByRole('heading', { name: heading })).toBeVisible();
    }
    await expect(footer).toContainText('tidak diindeks');
    await expect(footer.getByRole('link', { name: 'Katalog desain' })).toHaveAttribute(
      'href',
      '/design',
    );
  });

  test('tombol WhatsApp melayang muncul setelah menggulir', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByTestId('whatsapp-fab')).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5));
    const fab = page.getByTestId('whatsapp-fab');
    await expect(fab).toBeVisible();
    await expect(fab).toHaveAttribute('href', /wa\.me/);
  });

  test.describe('/pricelist', () => {
    test('ringkasan produk, empat paket, tabel perbandingan, ketentuan, FAQ', async ({ page }) => {
      await open(page, '/pricelist');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Paket undangan');
      await expect(page.getByTestId('products-grid').locator('li')).toHaveCount(3);
      await expect(page.getByTestId('products-grid')).toContainText('Segera hadir');
      await expect(page.getByTestId('plan-grid').locator('article')).toHaveCount(4);

      const table = page.locator('table');
      await expect(table).toBeVisible();
      const rows = table.locator('tbody tr');
      expect(await rows.count()).toBeGreaterThan(20);
      // Semua tier punya kolom.
      for (const tier of ['Basic', 'Premium', 'Eksklusif', 'Luxury']) {
        await expect(table.locator('thead')).toContainText(tier);
      }

      await expect(page.locator('#ketentuan')).toContainText('biaya administrasi');
      await expect(page.getByTestId('faq-item-0')).toBeVisible();
    });

    test('tabel perbandingan bisa digeser tanpa merusak layout', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, '/pricelist');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      const scroller = page.locator('table').locator('xpath=..');
      const canScroll = await scroller.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      );
      expect(canScroll).toBe(true);
    });

    test('CTA mengarah ke pembuatan undangan', async ({ page }) => {
      await open(page, '/pricelist');
      await expect(page.getByTestId('pricelist-cta')).toHaveAttribute('href', '/configuration/new');
      await expect(page.getByTestId('plan-eksklusif-cta')).toHaveAttribute(
        'href',
        '/configuration/new',
      );
    });
  });

  test('tanpa scroll horizontal di 360/390/430 (beranda & harga)', async ({ page }) => {
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of ['/', '/pricelist']) {
        await open(page, path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} @ ${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('reduced-motion: konten reveal tetap tampil', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    const reveal = page.locator('[data-reveal]').first();
    await expect(reveal).toHaveAttribute('data-reveal', 'in');
    // Transisi bisa berjalan singkat; tunggu sampai opacity benar-benar 1.
    await expect(reveal).toHaveCSS('opacity', '1');
  });

  test('tidak ada gambar rusak di beranda & halaman harga', async ({ page }) => {
    for (const path of ['/', '/pricelist']) {
      await open(page, path);
      await page.waitForLoadState('networkidle');
      const broken = await page.evaluate(
        () =>
          [...document.querySelectorAll('img')].filter(
            (img) => img.complete && img.naturalWidth === 0,
          ).length,
      );
      expect(broken, path).toBe(0);
    }
  });
});

test.describe('Kalkulator biaya & bukti sosial (Fase 26C)', () => {
  const rupiah = (text: string | null): number => Number((text ?? '').replace(/[^0-9]/g, ''));

  test('rincian biaya = paket + biaya admin, dan berubah saat paket diganti', async ({ page }) => {
    await open(page, '/');
    const calc = page.getByTestId('cost-calculator');
    await calc.scrollIntoViewIfNeeded();
    await expect(calc).toBeVisible();

    const planLine = rupiah(await page.getByTestId('cost-plan-line').innerText());
    const admin = rupiah(await page.getByTestId('cost-admin').innerText());
    const total = rupiah(await page.getByTestId('cost-total').innerText());
    expect(planLine).toBeGreaterThan(0);
    expect(total).toBe(planLine + admin);

    // Ganti paket → total ikut berubah (harga dibaca dari tabel plans).
    const premium = page.getByTestId('cost-plan-premium');
    if (await premium.count()) {
      await premium.check({ force: true });
      const newPlan = rupiah(await page.getByTestId('cost-plan-line').innerText());
      const newTotal = rupiah(await page.getByTestId('cost-total').innerText());
      expect(newPlan).not.toBe(planLine);
      expect(newTotal).toBe(newPlan + admin);
    }
  });

  test('proses 4 langkah, jaminan, dan cuplikan vendor tampil', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByTestId('process-steps').locator('li')).toHaveCount(4);
    await expect(page.getByTestId('guarantee-block')).toBeVisible();
    await expect(page.getByTestId('vendor-teaser')).toBeVisible();
    await expect(page.getByTestId('vendor-teaser-cta')).toHaveAttribute('href', '/vendor');
  });

  test('angka bukti sosial menyebut tema siap pakai selama pemakaian < 100', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByTestId('stats-caption')).toContainText('tema siap pakai');
  });
});
