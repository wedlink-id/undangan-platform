import { expect, test, type Page } from '@playwright/test';

const INVITATION_ID = '55555555-5555-4555-8555-555555555555';
const BASIC_INVITATION_ID = '66666666-6666-4666-8666-666666666666';

async function openLive(page: Page, query: string) {
  await page.goto(`/dev/theme-preview?live=1&${query}`);
  await page.getByTestId('open-invitation').click({ force: true });
  await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 20_000 });
}

async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill('Rahasia123!');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

test.describe('RSVP publik (Fase 3)', () => {
  test('RSVP hadir berhasil, tiket QR muncul dan bisa diunduh', async ({ page }) => {
    await openLive(page, 'theme=rose-garden&code=budi-x5&to=Bapak%20Budi%20Santoso');

    await page.getByLabel(/Jumlah Tamu/).fill('2');
    await page.getByTestId('rsvp-submit').click();

    await expect(page.getByTestId('rsvp-success')).toBeVisible();
    await expect(page.getByTestId('qr-ticket')).toBeVisible();
    const download = page.getByTestId('qr-download');
    await expect(download).toBeVisible({ timeout: 15_000 });
    await expect(download).toHaveAttribute('href', /^data:image\/png;base64,/);
  });

  test('jumlah tamu melebihi batas ditolak server', async ({ page }) => {
    await openLive(page, 'theme=minimal-mono&code=ratna-x6&to=Ibu%20Ratna%20Dewi');

    await page.getByLabel(/Jumlah Tamu/).fill('5');
    await page.getByTestId('rsvp-submit').click();

    await expect(page.getByTestId('rsvp-error')).toContainText(/melebihi batas/i);
    await expect(page.getByTestId('rsvp-success')).toHaveCount(0);
    await expect(page.getByTestId('qr-ticket')).toHaveCount(0);
  });

  test('spam RSVP berulang kena rate limit', async ({ page }) => {
    await openLive(page, 'theme=vintage-letter&code=maya-x9&to=Ibu%20Maya');

    // Batas per-kode tamu dipakai bersama oleh semua proyek Playwright pada satu
    // server (lihat playwright.config: RATE_LIMIT_RSVP_CODE = 4). Kirim jauh lebih
    // banyak daripada batas itu di dalam test ini saja, supaya hasilnya tidak
    // bergantung pada urutan proyek mobile/desktop.
    const ATTEMPTS = 10;
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      await page.getByTestId('rsvp-submit').click();
      await page.waitForTimeout(400);
    }

    await expect(page.getByTestId('rsvp-error')).toContainText(/Terlalu banyak/i);
  });
});

test.describe('Ucapan & moderasi (Fase 3)', () => {
  test('ucapan terkirim, tampil, lalu disembunyikan pemilik', async ({ browser, page }) => {
    const unique = `Selamat menempuh hidup baru, semoga bahagia selalu ${Date.now()}`;
    await openLive(page, 'theme=rose-garden&code=adi-x7&to=Saudara%20Adi');

    await page.getByLabel(/Ucapan dan doa/).fill(unique);
    await page.getByTestId('wish-submit').click();
    await expect(page.getByTestId('wish-success')).toBeVisible();
    await expect(page.getByTestId('wish-item').filter({ hasText: unique })).toHaveCount(1);

    // Pemilik undangan menyembunyikan ucapan tersebut.
    const ownerContext = await browser.newContext();
    const ownerPage = await ownerContext.newPage();
    await login(ownerPage, 'client@undangan.test');
    await ownerPage.goto(`/configuration/${INVITATION_ID}/wishes`);
    const row = ownerPage.locator('li').filter({ hasText: unique });
    await expect(row).toHaveCount(1);
    await row.getByRole('button', { name: 'Sembunyikan' }).click();
    await ownerContext.close();

    // Tamu memuat ulang: ucapan tidak lagi tampil di halaman publik.
    await openLive(page, 'theme=rose-garden&code=adi-x7&to=Saudara%20Adi');
    await expect(page.getByTestId('wish-item').filter({ hasText: unique })).toHaveCount(0);
  });

  test('ucapan dengan kata terlarang ditolak', async ({ page }) => {
    await openLive(page, 'theme=minimal-mono&code=hendra-x8&to=Bapak%20Hendra');
    await page.getByLabel(/Ucapan dan doa/).fill('Dasar goblok panitianya');
    await page.getByTestId('wish-submit').click();
    await expect(page.getByTestId('wish-error')).toContainText(/kata yang tidak diperbolehkan/i);
  });
});

test.describe('Bahasa, navigasi, dan kuota galeri', () => {
  test('switch bahasa hanya muncul untuk paket eksklusif+', async ({ page }) => {
    await openLive(page, 'theme=rose-garden&code=sutrisno-x1&plan=premium');
    await expect(page.getByTestId('language-switch')).toHaveCount(0);

    await page.goto('/dev/theme-preview?live=1&theme=rose-garden&code=sutrisno-x1&plan=eksklusif');
    await page.getByTestId('open-invitation').click({ force: true });
    await expect(page.getByTestId('cover-layer')).toBeHidden({ timeout: 20_000 });

    const switcher = page.getByTestId('language-switch');
    await expect(switcher).toBeVisible();
    await expect(page.getByTestId('bottom-nav')).toContainText('Awal');

    await switcher.getByRole('button', { name: 'EN' }).click();
    await expect(page.getByTestId('bottom-nav')).toContainText('Home');
    await expect(page.getByRole('heading', { name: 'With joyful hearts' })).toBeVisible();

    await switcher.getByRole('button', { name: 'ID' }).click();
    await expect(page.getByTestId('bottom-nav')).toContainText('Awal');
  });

  test('bottom nav bisa dimatikan per tema (minimal-mono)', async ({ page }) => {
    await openLive(page, 'theme=minimal-mono&code=bambang-x3');
    await expect(page.getByTestId('scroll-progress')).toBeAttached();
    await expect(page.getByTestId('bottom-nav')).toHaveCount(0);
  });

  test('kuota galeri dipaksa di server (paket Basic = 2)', async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chromium', 'mutasi data mock: cukup satu project');
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'client2@undangan.test');
    await page.goto(`/configuration/${BASIC_INVITATION_ID}/gallery`);

    // Bersihkan foto lama agar test idempoten.
    while ((await page.getByRole('button', { name: 'Hapus' }).count()) > 0) {
      await page.getByRole('button', { name: 'Hapus' }).first().click();
      await page.waitForTimeout(500);
    }

    // Tunggu jumlah foto benar-benar bertambah sebelum menambah berikutnya,
    // supaya tidak ada dua permintaan yang balapan (penyebab flake lama).
    for (const [index, name] of ['foto-satu', 'foto-dua'].entries()) {
      await page.getByLabel('URL foto').fill(`https://example.com/${name}.webp`);
      await page.getByLabel('Teks alternatif (alt)').fill(name);
      await page.getByRole('button', { name: 'Tambah foto' }).click();
      await expect(page.getByText(`Kuota paket: ${index + 1} / 2 foto`)).toBeVisible({
        timeout: 15_000,
      });
    }

    await expect(page.getByText('Kuota paket: 2 / 2 foto')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kuota penuh' })).toBeDisabled();

    // Bypass UI: buka paksa input & tombol, server harus tetap menolak.
    await page.evaluate(() => {
      for (const element of document.querySelectorAll<HTMLInputElement>('input[disabled]')) {
        element.removeAttribute('disabled');
      }
      for (const element of document.querySelectorAll<HTMLButtonElement>('button[disabled]')) {
        element.removeAttribute('disabled');
      }
    });
    await page.getByLabel('URL foto').fill('https://example.com/foto-tiga.webp');
    await page.getByRole('button', { name: 'Kuota penuh' }).click();

    await expect(page.getByRole('alert').filter({ hasText: /membatasi 2 foto/i })).toBeVisible();
    await context.close();
  });
});
