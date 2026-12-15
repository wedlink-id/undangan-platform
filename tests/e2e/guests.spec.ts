import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

async function createInvitation(page: Page, theme: string, slug: string) {
  await page.goto('/configuration/new');
  await page.getByTestId(`theme-option-${theme}`).click();
  await page.getByPlaceholder('Laras').fill('Sinta');
  await page.getByPlaceholder('Bima').fill('Rama');
  await page.getByTestId('slug-input').fill(slug);
  await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
  await page.getByTestId('submit-invitation').click();
  await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
  return new URL(page.url()).pathname.split('/').pop() ?? '';
}

test.describe.serial('Manajemen tamu', () => {
  const suffix = Date.now().toString(36).slice(-6);
  const premiumSlug = `tamu-${suffix}`;
  const basicSlug = `tamub-${suffix}`;
  const luxurySlug = `tamul-${suffix}`;
  let premiumId = '';
  let basicId = '';
  let luxuryId = '';

  test('menyiapkan undangan premium, basic, dan eksklusif', async ({ page }) => {
    await login(page);
    premiumId = await createInvitation(page, 'rose-garden', premiumSlug);
    basicId = await createInvitation(page, 'minimal-mono', basicSlug);
    luxuryId = await createInvitation(page, 'royal-gold', luxurySlug);
    expect(premiumId).toHaveLength(36);
    expect(basicId).toHaveLength(36);
    expect(luxuryId).toHaveLength(36);
  });

  test('tambah, cari, edit, nomor WA dinormalkan, hapus', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${premiumId}/guests`);

    await page.getByTestId('add-guest').click();
    await page.getByTestId('guest-name-input').fill('Budi Santoso');
    await page.getByTestId('guest-phone-input').fill('0812-3456-7890');
    await page.getByTestId('save-guest').click();
    await expect(page.getByTestId('guest-dialog')).toBeHidden({ timeout: 15_000 });
    await expect(page.getByTestId('guest-stats')).toContainText('1 tamu', { timeout: 15_000 });

    // WA link memakai nomor 62…
    const wa = page.getByTestId('wa-link').first();
    await expect(wa).toHaveAttribute('href', /wa\.me\/6281234567890\?text=/);

    // Cari
    await page.getByTestId('guest-search').fill('budi');
    await expect(page.getByTestId('guest-row')).toHaveCount(1);
    await page.getByTestId('guest-search').fill('tidak-ada');
    await expect(page.getByTestId('guest-row')).toHaveCount(0);
    await page.getByTestId('guest-search').fill('');

    // Edit
    await page.getByTestId('guest-row').first().getByRole('button', { name: 'Edit' }).click();
    await page.getByTestId('guest-name-input').fill('Budi Santoso Jaya');
    await page.getByTestId('save-guest').click();
    await expect(page.getByTestId('guest-dialog')).toBeHidden({ timeout: 15_000 });
    await expect(page.getByTestId('guest-row').first()).toContainText('Budi Santoso Jaya');

    // Filter status & sort tetap bekerja
    await page.getByTestId('guest-filter-status').selectOption('pending');
    await expect(page.getByTestId('guest-row')).toHaveCount(1);

    // Hapus
    await page.getByTestId('guest-row').first().getByRole('button', { name: '✕' }).click();
    await expect(page.getByTestId('guest-stats')).toContainText('0 tamu', { timeout: 15_000 });
  });

  test('impor CSV: pratinjau, duplikat, dan baris tidak valid', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${premiumId}/guests`);
    await page.getByTestId('guest-tab-impor').click();

    const csv = [
      'nama,sapaan,telepon,grup,jumlah',
      'Bapak Andi,Bapak,081111111111,Keluarga,2',
      'Ibu Rina,Ibu,,Teman,3',
      'Bapak Andi,Bapak,081111111111,Keluarga,2',
      'Tanpa Nomor,Saudara,123,Bebas,2',
    ].join('\n');

    await page.getByTestId('import-file').setInputFiles({
      name: 'tamu.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv),
    });
    await expect(page.getByTestId('import-preview')).toContainText('2 siap diimpor');
    await expect(page.getByTestId('import-preview')).toContainText('1 duplikat');
    await expect(page.getByTestId('import-preview')).toContainText('1 tidak valid');

    await page.getByTestId('confirm-import').click();
    await expect(page.getByTestId('guest-stats')).toContainText('2 tamu', { timeout: 20_000 });
    await expect(page.getByTestId('import-message')).toContainText('2 tamu diimpor');

    // Grup otomatis dibuat dari kolom grup.
    await page.getByTestId('guest-tab-grup').click();
    await expect(page.getByTestId('groups-panel')).toContainText('Keluarga');
    await expect(page.getByTestId('groups-panel')).toContainText('Teman');
  });

  test('template WhatsApp bisa diedit & pratinjau mengikuti', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${premiumId}/guests`);
    await page.getByTestId('guest-tab-whatsapp').click();
    const template = page.getByTestId('wa-template');
    await template.fill('Halo {nama}, ini undangan {couple}. {link}');
    await expect(page.getByTestId('wa-preview')).toContainText('Halo Bapak Andi');
    await expect(page.getByTestId('wa-preview')).toContainText('Sinta & Rama');
  });

  test('grup ada, tetapi versi per grup ditolak server untuk paket di bawah Luxury', async ({
    page,
  }) => {
    await login(page);
    await page.goto(`/configuration/${premiumId}/guests`);
    await page.getByTestId('guest-tab-grup').click();
    await page.getByTestId('edit-group-Keluarga').click();
    await expect(page.getByTestId('group-override-editor')).toBeVisible();

    // Paket Premium: menu Versi terkunci dan server menolak override (docs/13).
    await page.getByTestId('save-group-override').click();
    await expect(page.getByTestId('groups-panel')).toContainText('Luxury', { timeout: 15_000 });
  });

  test('kuota paket basic ditolak di server saat impor', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${basicId}/guests`);
    await page.getByTestId('guest-tab-impor').click();

    const rows = ['nama,sapaan,telepon,grup,jumlah'];
    for (let index = 0; index < 3; index += 1) {
      rows.push(`Tamu ${index},Bapak,,,2`);
    }
    await page.getByTestId('import-file').setInputFiles({
      name: 'banyak.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(rows.join('\n')),
    });
    await expect(page.getByTestId('import-preview')).toContainText('3 siap diimpor');
    await page.getByTestId('confirm-import').click();
    // Basic tidak menyertakan link nama tamu (docs/13 §1).
    await expect(page.getByText(/tidak termasuk link nama tamu/i)).toBeVisible({
      timeout: 20_000,
    });
  });

  test('1000 tamu: impor & tabel ter-virtualisasi', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-390', 'impor 1000 baris cukup di desktop');
    test.setTimeout(180_000);
    await login(page);
    await page.goto(`/configuration/${luxuryId}/guests`);
    await page.getByTestId('guest-tab-impor').click();

    const rows = ['nama,sapaan,telepon,grup,jumlah'];
    for (let index = 0; index < 1000; index += 1) {
      rows.push(`Tamu Massal ${index},Bapak,,Massal,2`);
    }
    await page.getByTestId('import-file').setInputFiles({
      name: 'seribu.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(rows.join('\n')),
    });
    await expect(page.getByTestId('import-preview')).toContainText('1000 siap diimpor');
    await page.getByTestId('confirm-import').click();
    await expect(page.getByTestId('guest-stats')).toContainText('1000 tamu', { timeout: 60_000 });

    await page.getByTestId('guest-tab-daftar').click();
    await expect(page.getByTestId('guest-count')).toContainText('1000 hasil');
    const rendered = await page.getByTestId('guest-row').count();
    expect(rendered).toBeLessThan(30);

    // Scroll & pencarian tetap responsif.
    await page.getByTestId('guest-scroll').evaluate((element) => {
      element.scrollTop = 3000;
    });
    await page.getByTestId('guest-search').fill('Tamu Massal 9');
    await expect(page.getByTestId('guest-count')).toContainText('111 hasil');
  });
});
