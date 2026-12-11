import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

/** Buka undangan contoh laras-bima (punya tamu) lalu kembalikan id-nya. */
async function openFirstInvitation(page: Page): Promise<string> {
  await page.goto('/configuration');
  // Kartu undangan lain tanpa tamu juga ada (tema-uji), jadi pilih yang jelas.
  const card = page.locator('li').filter({ hasText: '/laras-bima' }).first();
  const link = card.getByRole('link', { name: 'Kelola' });
  await expect(link).toBeVisible();
  const href = await link.getAttribute('href');
  const id = (href ?? '').match(/\/configuration\/([0-9a-f-]{36})/)?.[1];
  if (!id) throw new Error('id undangan tidak ditemukan');
  await page.goto(`/configuration/${id}`);
  return id;
}

test.describe('Buku tamu hari H (Fase 20A)', () => {
  test('mencatat kehadiran dari daftar nama dan menolak duplikat', async ({ page }) => {
    await login(page);
    const id = await openFirstInvitation(page);
    await page.goto(`/configuration/${id}/checkin`);

    const panel = page.getByTestId('checkin-panel');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('checkin-recent')).toBeVisible();

    // Tamu pertama di daftar (urut nama) dicatat hadir.
    const guestButtons = page.locator('button[data-testid^="checkin-guest-"]');
    await expect(guestButtons.first()).toBeVisible();
    const firstTestId = await guestButtons.first().getAttribute('data-testid');
    await guestButtons.first().click();

    // Layar sapa + ringkasan ikut berubah.
    await expect(page.getByTestId('checkin-greeting')).toBeVisible();
    await expect(page.getByTestId('checkin-greeting')).toContainText(/Kedatangan #\d+/);
    await expect(page.getByTestId('checkin-recent')).toContainText(/#\d+/);

    // Tamu yang sama tidak bisa dicatat dua kali: tombolnya hilang, badge Hadir muncul.
    // Diperiksa lewat data-testid tamu itu sendiri supaya tidak terpengaruh spec lain
    // yang mencatat tamu berbeda pada undangan yang sama saat test berjalan paralel.
    if (!firstTestId) throw new Error('data-testid tamu tidak ditemukan');
    await expect(page.getByTestId(firstTestId)).toHaveCount(0);
    await expect(page.getByTestId('checkin-guest-list')).toContainText('Hadir');
  });

  test('token QR yang tidak dikenal ditolak dengan pesan jelas', async ({ page }) => {
    await login(page);
    const id = await openFirstInvitation(page);
    await page.goto(`/configuration/${id}/checkin`);

    await page.getByTestId('checkin-token-input').fill('f'.repeat(32));
    await page.getByTestId('checkin-token-submit').click();
    await expect(page.getByText('Tamu tidak ditemukan di undangan ini.')).toBeVisible();
  });

  test('halaman kartu QR menampilkan QR per tamu dan bisa dicetak', async ({ page }) => {
    await login(page);
    const id = await openFirstInvitation(page);
    await page.goto(`/configuration/${id}/tiket`);

    const tickets = page.locator('li[data-testid^="ticket-"]');
    await expect(tickets.first()).toBeVisible();
    await expect(tickets.first().locator('img')).toHaveAttribute('src', /^data:image\/png/);
    await expect(page.getByTestId('print-tickets')).toBeVisible();
  });
});
