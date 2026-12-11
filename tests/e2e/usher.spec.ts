import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };
const PIN = '246810';

async function login(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

/** Buka undangan contoh laras-bima dan kembalikan id-nya. */
async function openInvitation(page: Page): Promise<string> {
  await page.goto('/configuration');
  const card = page.locator('li').filter({ hasText: '/laras-bima' }).first();
  await card.getByRole('link', { name: 'Kelola' }).click();
  await expect(page).toHaveURL(/\/configuration\/[0-9a-f-]{36}$/);
  const id = page.url().match(/\/configuration\/([0-9a-f-]{36})/)?.[1];
  if (!id) throw new Error('id undangan tidak ditemukan');
  return id;
}

test.describe('Aplikasi usher (Fase 20A lanjutan)', () => {
  test('PIN acara membuka mode usher, salah PIN ditolak', async ({ page }) => {
    await login(page);
    const id = await openInvitation(page);
    await page.goto(`/configuration/${id}/checkin`);

    // Pemilik mengatur PIN.
    await page.getByTestId('usher-pin-new').fill(PIN);
    await page.getByTestId('usher-pin-save').click();
    await expect(page.getByText('PIN usher disimpan.')).toBeVisible();

    // Usher membuka aplikasinya tanpa akun.
    await page.context().clearCookies();
    await page.goto('/usher/laras-bima');
    await expect(page.getByTestId('usher-gate')).toBeVisible();

    await page.getByTestId('usher-pin-input').fill('111111');
    await page.getByTestId('usher-pin-submit').click();
    await expect(page.getByTestId('usher-gate')).toContainText('PIN salah');

    await page.getByTestId('usher-pin-input').fill(PIN);
    await page.getByTestId('usher-pin-submit').click();
    await expect(page.getByTestId('usher-panel')).toBeVisible();
    await expect(page.getByTestId('usher-gate')).toHaveCount(0);
  });

  test('usher mencatat kehadiran lalu keluar dari perangkat', async ({ page }) => {
    await login(page);
    const id = await openInvitation(page);
    await page.goto(`/configuration/${id}/checkin`);
    await page.getByTestId('usher-pin-new').fill(PIN);
    await page.getByTestId('usher-pin-save').click();
    await expect(page.getByText('PIN usher disimpan.')).toBeVisible();

    await page.context().clearCookies();
    await page.goto('/usher/laras-bima');
    await page.getByTestId('usher-pin-input').fill(PIN);
    await page.getByTestId('usher-pin-submit').click();
    await expect(page.getByTestId('usher-panel')).toBeVisible();

    const guestButtons = page.locator('button[data-testid^="usher-guest-"]');
    await expect(guestButtons.first()).toBeVisible();
    await guestButtons.first().click();
    await expect(page.getByTestId('usher-greeting')).toContainText(/Kedatangan #\d+/);
    await expect(page.getByTestId('usher-recent')).toContainText(/#\d+/);

    // Sesi usher bertahan saat halaman dimuat ulang, lalu diakhiri tombol Keluar.
    await page.reload();
    await expect(page.getByTestId('usher-panel')).toBeVisible();
    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page.getByTestId('usher-gate')).toBeVisible();
  });

  test('check-in saat offline masuk antrean dan tersinkron saat online', async ({
    page,
    context,
  }) => {
    await login(page);
    const id = await openInvitation(page);
    await page.goto(`/configuration/${id}/checkin`);
    await page.getByTestId('usher-pin-new').fill(PIN);
    await page.getByTestId('usher-pin-save').click();
    await expect(page.getByText('PIN usher disimpan.')).toBeVisible();

    await page.context().clearCookies();
    await page.goto('/usher/laras-bima');
    await page.getByTestId('usher-pin-input').fill(PIN);
    await page.getByTestId('usher-pin-submit').click();
    await expect(page.getByTestId('usher-panel')).toBeVisible();

    await context.setOffline(true);
    const guestButtons = page.locator('button[data-testid^="usher-guest-"]');
    await expect(guestButtons.first()).toBeVisible();
    await guestButtons.first().click();
    await expect(page.getByTestId('usher-queue-count')).toContainText('menunggu sinkronisasi');
    await expect(page.getByTestId('usher-guest-list')).toContainText('Menunggu sinkron');

    await context.setOffline(false);
    // Event "online" memicu sinkron otomatis; tunggu antrean kosong.
    await expect(page.getByTestId('usher-queue-count')).toHaveCount(0);
  });
});
