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

async function addGuest(page: Page, name: string, phone: string) {
  await page.getByTestId('add-guest').click();
  await page.getByTestId('guest-name-input').fill(name);
  await page.getByTestId('guest-phone-input').fill(phone);
  await page.getByTestId('save-guest').click();
  await expect(page.getByTestId('guest-dialog')).toBeHidden({ timeout: 15_000 });
}

/** Klik tombol yang membuka wa.me di tab baru; tab ditutup langsung. */
async function clickOpeningWhatsApp(page: Page, testId: string) {
  const [popup] = await Promise.all([
    page.waitForEvent('popup', { timeout: 15_000 }),
    page.getByTestId(testId).click(),
  ]);
  expect(popup.url()).toMatch(/wa\.me|api\.whatsapp\.com/);
  await popup.close();
}

test.describe.serial('Antrean WhatsApp massal (Q2)', () => {
  const suffix = Date.now().toString(36).slice(-6);
  let invitationId = '';

  test('menyiapkan undangan + dua tamu bernomor', async ({ page }) => {
    await login(page);
    invitationId = await createInvitation(page, 'rose-garden', `wa-${suffix}`);
    await page.goto(`/configuration/${invitationId}/guests`);
    await addGuest(page, 'Budi Antre', '081211110001');
    await addGuest(page, 'Sari Antre', '081211110002');
    await expect(page.getByTestId('guest-stats')).toContainText('2 tamu', { timeout: 15_000 });
  });

  test('pilih tamu → antrean → kirim satu per satu, status tersimpan', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/guests`);

    await page.getByLabel('Pilih Budi Antre').check();
    await page.getByLabel('Pilih Sari Antre').check();
    await expect(page.getByTestId('wa-queue-selected')).toContainText('Antrean WA (2)');
    await page.getByTestId('wa-queue-selected').click();

    await expect(page.getByTestId('wa-queue')).toBeVisible();
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 2');
    await expect(page.getByTestId('wa-queue-name')).toContainText('Budi Antre');

    // Template bisa diedit dan pesan antrean mengikuti.
    await page
      .getByTestId('wa-template')
      .fill('Halo {nama}, ini undangan {pria} & {wanita}. {link_personal}');
    await expect(page.getByTestId('wa-queue-message')).toContainText('Halo Budi Antre');
    await expect(page.getByTestId('wa-queue-message')).toContainText('Rama & Sinta');

    // Kirim tamu pertama: wa.me dibuka, status langsung ditandai.
    await clickOpeningWhatsApp(page, 'wa-send');
    await expect(page.getByTestId('wa-notice')).toContainText('1 tamu ditandai terkirim', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 1');
    await expect(page.getByTestId('wa-queue-name')).toContainText('Sari Antre');

    // Kirim tamu kedua → antrean selesai.
    await clickOpeningWhatsApp(page, 'wa-send');
    await expect(page.getByTestId('wa-queue-done')).toBeVisible({ timeout: 20_000 });

    // Status tersimpan di server: muat ulang lalu periksa daftar tamu.
    await page.reload();
    await page.getByTestId('guest-tab-daftar').click();
    await expect(page.getByTestId('guest-wa-status')).toHaveCount(2);
    await expect(page.getByTestId('guest-row').first()).toContainText('WA sudah dikirim');

    // Tidak ada kiriman ganda: antrean kosong.
    await page.getByTestId('guest-tab-whatsapp').click();
    await expect(page.getByTestId('wa-stats')).toContainText('2 terkirim');
    await expect(page.getByTestId('wa-start-queue')).toBeDisabled();
  });

  test('filter status, tandai belum terkirim, dan nomor salah', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/guests`);
    await page.getByTestId('guest-tab-whatsapp').click();

    // Dua tamu sudah terkirim dari tes sebelumnya.
    await expect(page.getByTestId('wa-status-row')).toHaveCount(2);
    await page.getByTestId('wa-filter-terkirim').click();
    await expect(page.getByTestId('wa-status-row')).toHaveCount(2);
    await page.getByTestId('wa-filter-belum').click();
    await expect(page.getByTestId('wa-filter-empty')).toBeVisible();

    // "Tandai belum terkirim" mengembalikan tamu ke antrean.
    await page.getByTestId('wa-filter-terkirim').click();
    await page.getByTestId('wa-unsend-row').first().click();
    await expect(page.getByTestId('wa-notice')).toContainText('belum terkirim', {
      timeout: 20_000,
    });
    await page.getByTestId('wa-filter-belum').click();
    await expect(page.getByTestId('wa-status-row')).toHaveCount(1);

    // Nomor salah memakai status "tidak terkirim" yang bisa disaring.
    await page.getByTestId('wa-filter-terkirim').click();
    await page.getByTestId('wa-failed-row').first().click();
    await expect(page.getByTestId('wa-notice')).toContainText('tidak terkirim', {
      timeout: 20_000,
    });
    await page.getByTestId('wa-filter-tidak_terkirim').click();
    await expect(page.getByTestId('wa-status-row')).toHaveCount(1);

    // Kedua tamu kembali bisa masuk antrean (tidak ada kiriman ganda yang diam-diam).
    await expect(page.getByTestId('wa-start-queue')).toContainText('Mulai antrean (2)');
    await page.getByTestId('wa-start-queue').click();
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 2');

    await page.getByTestId('wa-mark-unsent').click();
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 1', {
      timeout: 20_000,
    });
    await page.getByTestId('wa-mark-unsent').click();
    await expect(page.getByTestId('wa-queue-done')).toBeVisible({ timeout: 20_000 });
  });

  test('tanpa nomor: tamu tidak masuk antrean & pesan jelas', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/guests`);
    await addGuest(page, 'Tanpa Nomor', '');
    await expect(page.getByTestId('guest-stats')).toContainText('3 tamu', { timeout: 15_000 });

    await page.getByLabel('Pilih Tanpa Nomor').check();
    await expect(page.getByTestId('wa-queue-selected')).toContainText('Antrean WA (0)');
    await page.getByTestId('wa-queue-selected').click();
    await expect(page.getByTestId('guest-notice')).toContainText('belum punya nomor');
  });
});
