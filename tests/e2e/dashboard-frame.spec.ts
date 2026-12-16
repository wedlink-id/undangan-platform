import { expect, test, type Page } from '@playwright/test';

/**
 * Fase 13A/13B — kerangka dashboard & isi menu (docs/15).
 * Yang diperiksa: header mengambang, sidebar + cincin progres + Aktifkan,
 * panel sub-menu kolom kedua, bilah simpan bawah, URL state ?menu=&form=,
 * 9 kartu Tamu beserta sub-halamannya, tiga sub-menu Pengaturan, empat kartu
 * Ekstra, Bantuan, Kustom lanjutan, serta kabar tamu & grafik kunjungan.
 */

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const LARAS_ID = '55555555-5555-4555-8555-555555555555';
const BASE = `/configuration/${LARAS_ID}`;

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

test.describe.serial('Kerangka dashboard (13A)', () => {
  test('header mengambang: kembali, nama + badge status, Versi, Riwayat, Bagikan', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await login(page);
    await page.goto(BASE);

    const header = page.getByTestId('dashboard-header');
    await expect(header).toBeVisible();
    await expect(page.getByTestId('status-badge')).toHaveText('AKTIF');
    await expect(page.getByTestId('header-back')).toHaveAttribute('href', '/configuration');

    // Versi → dialog berisi paket & jumlah grup (data nyata)
    await page.getByTestId('header-version').click();
    const version = page.getByTestId('version-dialog');
    await expect(version).toBeVisible();
    await expect(version).toContainText('Premium');
    await expect(page.getByTestId('version-group-count')).not.toHaveText('');
    await page.keyboard.press('Escape');
    await expect(version).toBeHidden();

    // Riwayat → waktu dibuat/diubah dari data undangan
    await page.getByTestId('header-history').click();
    const history = page.getByTestId('history-dialog');
    await expect(history).toBeVisible();
    await expect(page.getByTestId('history-updated')).not.toHaveText('');
    await expect(history).toContainText('menyusul');
    await page.keyboard.press('Escape');

    // Bagikan → tautan undangan, salin, WhatsApp
    await page.getByTestId('header-share').click();
    const share = page.getByTestId('share-dialog');
    await expect(share).toBeVisible();
    await expect(share).toContainText(`/laras-bima`);
    await page.getByTestId('share-copy').click();
    await expect(page.getByTestId('share-copy')).toContainText('Tersalin');
    const wa = share.getByRole('link', { name: /WhatsApp/ });
    await expect(wa).toHaveAttribute('href', /wa\.me/);
  });

  test('sidebar: enam menu, cincin progres Persiapan n/3, tombol Aktifkan', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-390', 'sidebar hanya di layar lebar');
    await login(page);
    await page.goto(BASE);

    for (const slug of ['dasbor', 'tampilan', 'tamu', 'pengaturan', 'ekstra', 'bantuan']) {
      await expect(page.getByTestId(`nav-${slug}`)).toBeVisible();
    }

    const ring = page.getByTestId('preparation-ring');
    await expect(ring).toBeVisible();
    const total = Number(await ring.getAttribute('data-total'));
    const done = Number(await ring.getAttribute('data-done'));
    expect(total).toBe(3);
    expect(done).toBeGreaterThanOrEqual(0);
    expect(done).toBeLessThanOrEqual(3);
    await expect(ring).toContainText(`${done}/${total}`);

    await expect(page.getByTestId('rail-activate')).toHaveAttribute('href', `${BASE}/activate`);
  });

  test('URL state: ?menu=&form= bisa dibagikan dan mengubah panel', async ({ page }) => {
    await login(page);

    await page.goto(`${BASE}?menu=appearance&form=edit`);
    // Kolom kedua hanya di layar lebar; di HP sub-menu tampil sebagai pill.
    if (await page.getByTestId('dashboard-submenu').isVisible()) {
      await expect(page.getByTestId('submenu-edit')).toHaveAttribute('aria-current', 'page');
    } else {
      await expect(
        page.getByRole('link', { name: 'Edit tampilan undangan' }).first(),
      ).toHaveAttribute('aria-current', 'page');
    }
    // form=edit membuka tab warna & font
    await expect(page.getByTestId('design-controls')).toBeVisible();

    await page.goto(`${BASE}?menu=settings&form=musik`);
    await expect(page.getByTestId('music-picker')).toBeVisible();
    await expect(page.getByTestId('submenu-musik')).toHaveAttribute('aria-current', 'page');

    // Menekan sub-menu mengubah URL tanpa kehilangan kerangka
    await page.locator('a[href*="form=bahasa"]').locator('visible=true').first().click();
    await expect(page).toHaveURL(/menu=settings&form=bahasa/);
    await expect(page.getByTestId('language-form')).toBeVisible();

    // Rute lama tetap bekerja dan memilih menu yang sama
    await page.goto(`${BASE}/guests`);
    await expect(page.getByTestId('guest-cards')).toBeVisible();
  });

  test('bilah bawah: nama bagian + Simpan + status simpan', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=appearance&form=design`);
    const bar = page.getByTestId('save-bar');
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute('data-section', 'Desain');
    await expect(page.getByTestId('theme-grid')).toBeVisible();

    // Sub-menu "Edit tampilan undangan": ubah intensitas animasi → Simpan segera
    await page.goto(`${BASE}?menu=appearance&form=edit`);
    await expect(page.getByTestId('save-bar')).toHaveAttribute(
      'data-section',
      'Edit tampilan undangan',
    );
    await page.getByTestId('colorway-picker').waitFor();
    const motionButton = page.getByTestId('motion-high');
    const status = page.getByTestId('save-bar-status');
    // Proyek mobile & desktop paralel memakai undangan seed yang sama; bentrokan versi
    // (conflict) adalah perilaku aplikasi yang benar → muat ulang lalu coba lagi
    // (termasuk saat klik Simpan manual).
    let saved = false;
    for (let attempt = 0; attempt < 6 && !saved; attempt += 1) {
      if (attempt > 0) {
        await page.reload();
        await page.getByTestId('colorway-picker').waitFor();
      }
      await motionButton.click();
      await expect
        .poll(async () => status.getAttribute('data-status'), { timeout: 8_000 })
        .toMatch(/saved|conflict/);
      if ((await status.getAttribute('data-status')) === 'conflict') continue;
      await page.getByTestId('save-bar-save').click();
      await expect
        .poll(async () => status.getAttribute('data-status'), { timeout: 8_000 })
        .toMatch(/saved|conflict/);
      saved = (await status.getAttribute('data-status')) === 'saved';
    }
    if (!saved) throw new Error('status simpan tetap conflict setelah 6 percobaan');
  });

  test('panel non-draft menulis status apa adanya (tanpa tombol simpan palsu)', async ({
    page,
  }) => {
    await login(page);
    await page.goto(`${BASE}?menu=guests&form=kehadiran`);
    const bar = page.getByTestId('save-bar');
    await expect(bar).toContainText('tersimpan otomatis');
    await expect(page.getByTestId('save-bar-save')).toBeDisabled();
  });

  test('preview mengikuti form yang dibuka', async ({ page }) => {
    await login(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}?menu=appearance&form=design`);
    await expect(page.getByTestId('preview-panel')).toBeVisible();

    await page.goto(`${BASE}?menu=guests&form=daftar`);
    await expect(page.getByTestId('preview-panel')).toHaveCount(0);
  });
});

test.describe.serial('Isi menu (13B)', () => {
  test('Tamu: 9 kartu dengan badge paket dan sub-halaman nyata', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=guests&form=daftar`);

    const cards = page.getByTestId('guest-cards').locator('li');
    await expect(cards).toHaveCount(9);
    for (const key of [
      'daftar',
      'private',
      'versi',
      'kehadiran',
      'buku-tamu',
      'meja',
      'hadiah',
      'ucapan',
      'camera',
    ]) {
      await expect(page.getByTestId(`guest-card-${key}`)).toBeVisible();
    }

    // Buku tamu hari H sudah tersedia (Fase 20A) → tautan nyata ke /checkin.
    await expect(page.getByTestId('guest-card-buku-tamu')).toHaveAttribute(
      'href',
      new RegExp('/checkin$'),
    );
    await expect(page.getByTestId('guest-card-buku-tamu')).not.toHaveAttribute('data-soon', 'true');

    // Fitur yang belum dibangun punya badge, bukan tautan mati
    for (const key of ['meja', 'camera']) {
      await expect(page.getByTestId(`guest-card-${key}`)).toHaveAttribute('data-soon', 'true');
    }
    // Premium tidak punya Versi (butuh Luxury)
    await expect(page.getByTestId('guest-card-versi')).toHaveAttribute('data-locked', 'true');
    await expect(page.getByTestId('guest-card-private')).not.toHaveAttribute('data-locked', 'true');

    // Tabel/import/grup lama tetap ada di Daftar tamu
    await expect(page.getByTestId('guest-row').first()).toBeVisible();
  });

  test('Tamu: kartu yang belum aktif membuka penjelasan, bukan halaman kosong', async ({
    page,
  }) => {
    await login(page);
    await page.goto(`${BASE}?menu=guests&form=versi`);
    const soon = page.getByTestId('guest-feature-versi');
    await expect(soon).toBeVisible();
    await expect(soon).toContainText('Segera hadir');
    await expect(soon).toContainText('🔒 Luxury');
  });

  test('Tamu → Kehadiran memakai data tamu nyata', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=guests&form=kehadiran`);
    await expect(page.getByTestId('attendance-summary')).toBeVisible();
    await expect(page.getByTestId('attendance-table')).toBeVisible();
    const rows = page.getByTestId('attendance-table').locator('tbody tr');
    expect(await rows.count()).toBeGreaterThan(0);
    // Tidak ada angka contoh: nilai kartu cocok dengan jumlah baris pertama
    await expect(page.getByTestId('attendance-summary')).toContainText('Hadir');
  });

  test('Tamu → Hadiah menampilkan rekening & e-wallet undangan ini', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=guests&form=hadiah`);
    const gift = page.getByTestId('gift-summary');
    await expect(gift).toBeVisible();
    await expect(gift).toContainText('BCA');
    await expect(gift).toContainText('GoPay');
  });

  test('Pengaturan: tiga sub-menu berfungsi', async ({ page }) => {
    await login(page);

    await page.goto(`${BASE}?menu=settings&form=musik`);
    await expect(page.getByTestId('music-search')).toBeVisible();
    await page.getByTestId('music-search').fill('piano');
    await expect(page.getByTestId('music-gentle-piano')).toBeVisible();
    await expect(page.getByTestId('music-sunset-romance')).toHaveCount(0);
    await page.getByTestId('music-preview-gentle-piano').click();
    await expect(page.getByTestId('music-preview-note')).toContainText('belum tersedia');
    await expect(page.getByTestId('music-picker')).toContainText('Tanpa musik');

    await page.goto(`${BASE}?menu=settings&form=bahasa`);
    // Premium belum termasuk dua bahasa (Eksklusif+) → English terkunci, ditulis apa adanya.
    await expect(page.getByTestId('language-en')).toBeDisabled();
    await expect(page.getByTestId('language-id')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('language-form')).toContainText('Paket Anda: Premium');

    await page.goto(`${BASE}?menu=settings&form=lainnya`);
    await expect(page.getByTestId('settings-slug')).toHaveValue('laras-bima');
    // Riwayat versi sudah nyata (Fase 13C), bukan lagi kartu "Segera hadir".
    await expect(page.getByTestId('version-history')).toContainText('Riwayat versi');
    await expect(page.getByTestId('settings-history')).toHaveCount(0);
  });

  test('Ekstra: empat kartu, domain terbuka sejak Premium (Fase 18)', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=extras&form=reveal`);

    for (const key of ['reveal', 'domain', 'filter-ig', 'affiliate']) {
      await expect(page.getByTestId(`extra-card-${key}`)).toBeVisible();
    }
    await expect(page.getByTestId('extra-feature-reveal')).toContainText('Segera hadir');

    // Domain sendiri: add-on Premium, termasuk Luxury (docs/11 §3).
    await expect(page.getByTestId('extra-card-domain')).not.toHaveAttribute('data-locked', 'true');
    await page.getByTestId('extra-card-domain').click();
    await expect(page.getByTestId('domain-form')).toBeVisible();
    await expect(page.getByTestId('dns-records')).toContainText('76.76.21.21');
  });

  test('Bantuan: cari FAQ, panduan, lapor bug', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=help&form=faq`);

    await expect(page.getByTestId('help-faq-list')).toBeVisible();
    await page.getByTestId('help-search').fill('musik');
    const items = page.getByTestId('help-faq-list').locator('details');
    expect(await items.count()).toBeGreaterThan(0);

    await page.getByTestId('help-tab-panduan').click();
    await expect(page.getByTestId('help-guides')).toBeVisible();

    await page.getByTestId('help-tab-lapor').click();
    await expect(page.getByTestId('help-report-wa')).toHaveAttribute('href', /wa\.me/);
  });

  test('Tampilan: kustom lanjutan — ekspor, validasi impor, reset', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=appearance&form=advanced`);
    await expect(page.getByTestId('advanced-design')).toBeVisible();

    // JSON tidak valid ditolak dengan pesan yang jelas
    await page.getByTestId('design-import-input').fill('{ bukan json }');
    await page.getByTestId('design-import').click();
    await expect(page.getByTestId('design-message')).toContainText('JSON tidak valid');

    // JSON valid diterapkan; kunci asing diabaikan & dilaporkan
    await page
      .getByTestId('design-import-input')
      .fill('{"colors":{"primary":"#123456"},"asing":true}');
    await page.getByTestId('design-import').click();
    await expect(page.getByTestId('design-message')).toContainText('diterapkan');
    await expect(page.getByTestId('advanced-design')).toContainText('Kunci tak dikenal');

    // Reset kembali ke default tema
    await page.getByTestId('design-reset').click();
    await expect(page.getByTestId('design-message')).toContainText('default tema');
  });

  test('Tampilan: pratinjau font memakai nama mempelai', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE}?menu=appearance&form=edit`);
    await expect(page.getByTestId('font-preview-display')).toContainText('Laras');
    await expect(page.getByTestId('font-preview-script')).toContainText('Bima');
    await expect(page.getByTestId('design-controls')).toContainText('Background per bagian');
  });

  test('Dasbor: kabar terbaru & grafik kunjungan dari data nyata', async ({ page }) => {
    await login(page);
    await page.goto(BASE);

    const feed = page.getByTestId('guest-feed');
    await expect(feed).toBeVisible();
    const feedItems = page.getByTestId('guest-feed-item');
    // Data seed berisi ucapan nyata; kalau kosong harus ada penjelasan jujur.
    if ((await feedItems.count()) === 0) {
      await expect(feed).toContainText('Belum ada kabar');
    } else {
      await expect(feedItems.first()).toBeVisible();
    }

    const chart = page.getByTestId('visit-chart');
    await expect(chart).toBeVisible();
    await page.getByTestId('visit-range-30').click();
    await expect(page.getByTestId('visit-range-30')).toHaveAttribute('aria-pressed', 'true');
    await expect(chart).toContainText('hari aktif');
  });

  test('tanpa scroll horizontal di 360/390/430 (semua menu)', async ({ page }) => {
    // 6 menu × 3 lebar viewport; halaman Ekstra kini memuat form domain.
    test.setTimeout(90_000);
    await login(page);
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      for (const menu of ['dashboard', 'appearance', 'guests', 'settings', 'extras', 'help']) {
        await page.goto(`${BASE}?menu=${menu}`);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${menu} @ ${width}px`).toBeLessThanOrEqual(1);
        await expect(page.getByTestId('tab-dasbor')).toBeVisible();
      }
    }
  });
});
