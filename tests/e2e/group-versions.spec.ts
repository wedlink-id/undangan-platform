import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

test.describe.serial('Versi per kelompok + pengingat RSVP (Fase 16)', () => {
  const suffix = Date.now().toString(36).slice(-6);
  let invitationId = '';

  test('menyiapkan undangan Luxury dengan dua tamu', async ({ page }) => {
    await login(page);
    await page.goto('/configuration/new');
    await page.getByTestId('theme-option-royal-gold').click();
    await page.getByPlaceholder('Laras').fill('Sinta');
    await page.getByPlaceholder('Bima').fill('Rama');
    await page.getByTestId('slug-input').fill(`lux-${suffix}`);
    await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('submit-invitation').click();
    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
    invitationId = new URL(page.url()).pathname.split('/').pop() ?? '';

    await page.goto(`/configuration/${invitationId}/guests`);
    for (const name of ['Tamu Keluarga', 'Tamu Kantor']) {
      await page.getByTestId('add-guest').click();
      await page.getByTestId('guest-name-input').fill(name);
      await page.getByTestId('guest-phone-input').fill('081277770001');
      await page.getByTestId('save-guest').click();
      await expect(page.getByTestId('guest-dialog')).toBeHidden({ timeout: 15_000 });
    }
    await expect(page.getByTestId('guest-stats')).toContainText('2 tamu');
  });

  test('Tamu → Versi: buat grup, atur bahasa & section, simpan override', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}?menu=guests&form=versi`);
    await expect(page.getByTestId('group-versions-intro')).toBeVisible({ timeout: 30_000 });

    await page.getByTestId('new-group-name').fill('Keluarga');
    await page.getByTestId('create-group').click();
    await expect(page.getByTestId('edit-group-Keluarga')).toBeVisible({ timeout: 20_000 });

    await page.getByTestId('edit-group-Keluarga').click();
    await expect(page.getByTestId('group-override-editor')).toBeVisible();
    await page.getByTestId('group-lang-Keluarga').selectOption('en');
    await page.getByTestId('save-group-override').click();
    await expect(page.getByTestId('groups-panel')).toContainText('disimpan', { timeout: 20_000 });
  });

  test('pengingat RSVP: filter belum merespons → antrean WhatsApp', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/guests`);
    await page.getByTestId('guest-tab-whatsapp').click();

    const reminder = page.getByTestId('wa-rsvp-reminders');
    await expect(reminder).toBeVisible({ timeout: 20_000 });
    await expect(reminder).toContainText('2');
    await reminder.click();

    await expect(page.getByTestId('wa-queue')).toBeVisible();
    await expect(page.getByTestId('wa-queue-count')).toContainText('Tamu 1 dari 2');
    await expect(page.getByTestId('wa-notice')).toContainText('belum merespons');
    // Tidak ada pengiriman otomatis: hanya antrean yang dibuka.
    await expect(page.getByTestId('wa-send')).toBeVisible();
  });
});
