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
  await page.getByPlaceholder('Laras').fill('Nadia');
  await page.getByPlaceholder('Bima').fill('Fajar');
  await page.getByTestId('slug-input').fill(slug);
  await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
  await page.getByTestId('submit-invitation').click();
  await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
  return new URL(page.url()).pathname.split('/').pop() ?? '';
}

test.describe.serial('Tur onboarding, asisten, undo/redo, riwayat versi (Q4)', () => {
  const suffix = Date.now().toString(36).slice(-6);
  let invitationId = '';
  let base = '';

  test('menyiapkan undangan uji', async ({ page }) => {
    await login(page);
    invitationId = await createInvitation(page, 'rose-garden', `tur-${suffix}`);
    base = `/configuration/${invitationId}`;
  });

  test('tur tampil sekali, Lanjut bertahap, Cukup menutup permanen', async ({ page }) => {
    await login(page);
    await page.goto(base);

    const tour = page.getByTestId('dashboard-tour');
    await expect(tour).toBeVisible();
    await expect(page.getByTestId('tour-title')).toHaveText('Selamat datang di dasbor');

    // Balon tur punya titik langkah; titik aktif mengikuti posisi.
    await expect(page.getByTestId('tour-dots').locator('span')).toHaveCount(6);
    await expect(page.getByTestId('tour-dot-0')).toHaveAttribute('data-active', 'true');

    await page.getByTestId('tour-next').click();
    await expect(page.getByTestId('tour-title')).toContainText('Tampilan');
    await expect(page.getByTestId('tour-dot-1')).toHaveAttribute('data-active', 'true');
    await page.getByTestId('tour-next').click();
    await expect(page.getByTestId('tour-title')).toContainText('Konten');
    await expect(page.getByTestId('tour-dot-0')).not.toHaveAttribute('data-active', 'true');

    // "Cukup" menghentikan tur dan menandai semua langkah sudah dilihat.
    await page.getByTestId('tour-enough').click();
    await expect(tour).toBeHidden();

    await page.reload();
    await expect(page.getByTestId('dashboard-header')).toBeVisible();
    await expect(tour).toBeHidden();
  });

  test('tur bisa diulang dari halaman Bantuan dan ditutup dengan Esc', async ({ page }) => {
    await login(page);
    await page.goto(`${base}?menu=help&form=panduan`);

    await expect(page.getByTestId('help-panel')).toBeVisible();
    await page.getByTestId('help-replay-tour').click();
    await expect(page.getByTestId('dashboard-tour')).toBeVisible();
    await expect(page.getByTestId('tour-title')).toHaveText('Selamat datang di dasbor');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dashboard-tour')).toBeHidden();
  });

  test('asisten bantuan: balon sapaan sekali di Dasbor, tips sesuai halaman, diam diingat', async ({
    page,
  }) => {
    await login(page);
    await page.goto(base);

    // Tur otomatis tampil lebih dulu; balon sapaan muncul setelah tur ditutup.
    await expect(page.getByTestId('assistant-greeting')).toBeHidden();
    await page.getByTestId('tour-enough').click();
    const greeting = page.getByTestId('assistant-greeting');
    await expect(greeting).toBeVisible();
    await expect(page.getByTestId('assistant-greeting-text')).toContainText('Kak Tera');

    // Membuka tips dari balon sapaan; balon tidak muncul lagi sesudahnya.
    await page.getByTestId('assistant-greeting-open').click();
    const panel = page.getByTestId('assistant-panel');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Kak Tera');
    await expect(panel).toContainText('Mulai dari tur singkat');
    const button = page.getByTestId('assistant-button');
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    // Esc menutup panel tanpa mematikan asisten.
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(greeting).toBeHidden();

    // Tips mengikuti halaman yang sedang dibuka.
    await page.goto(`${base}?menu=guests&form=daftar`);
    await button.click();
    await expect(panel).toContainText('Impor tamu lebih cepat');
    await page.getByTestId('assistant-mute').click();
    await expect(panel).toBeHidden();

    await page.reload();
    await expect(page.getByTestId('assistant-button')).toHaveAttribute(
      'aria-label',
      'Tampilkan asisten bantuan',
    );
    await expect(page.getByTestId('assistant-greeting')).toBeHidden();
    await page.getByTestId('assistant-button').click();
    await expect(page.getByTestId('assistant-panel')).toBeVisible();
  });

  test('undo/redo desain & konten lewat tombol, Ctrl+Z, Ctrl+Y, dan Ctrl+Shift+Z', async ({
    page,
  }) => {
    await login(page);
    await page.goto(`${base}?menu=appearance&form=edit`);
    await page.getByTestId('appearance-tab-desain').click();
    await expect(page.getByTestId('contrast-report')).toBeVisible();

    const accent = page.getByLabel('Kode hex Aksen utama');
    const original = await accent.inputValue();
    const undo = page.getByTestId('undo-button');
    const redo = page.getByTestId('redo-button');

    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();

    await accent.fill('#1d4ed8');
    await accent.blur();
    await expect(undo).toBeEnabled();
    await expect(undo).toHaveAttribute('aria-label', /1 langkah/);

    // Pintasan papan tunjuk dipakai saat fokus di luar kolom isian.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Control+z');
    await expect(accent).toHaveValue(original);
    await expect(redo).toBeEnabled();

    await page.keyboard.press('Control+y');
    await expect(accent).toHaveValue('#1d4ed8');

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Control+z');
    await expect(accent).toHaveValue(original);
    await page.keyboard.press('Control+Shift+z');
    await expect(accent).toHaveValue('#1d4ed8');

    // Tombol ↶ / ↷ bekerja sama seperti pintasan.
    await undo.click();
    await expect(accent).toHaveValue(original);
    await redo.click();
    await expect(accent).toHaveValue('#1d4ed8');
  });

  test('undo/redo juga berlaku untuk konten', async ({ page }) => {
    await login(page);
    await page.goto(`${base}/content`);
    await expect(page.getByTestId('form-couple')).toBeVisible();

    const bride = page.locator('#bride-name');
    const before = await bride.inputValue();
    await bride.fill('Nama Undo');
    await bride.blur();

    const undo = page.getByTestId('undo-button');
    await expect(undo).toBeEnabled();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Control+z');
    await expect(bride).toHaveValue(before);

    await page.keyboard.press('Control+y');
    await expect(bride).toHaveValue('Nama Undo');
  });

  test('riwayat versi: simpan manual lalu pulihkan tanpa kehilangan tamu', async ({ page }) => {
    await login(page);

    // Isi nama mempelai, lalu simpan sebagai versi.
    await page.goto(`${base}/content`);
    const bride = page.locator('#bride-name');
    await bride.fill('Nadia Asli');
    await bride.blur();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    await page.goto(`${base}?menu=settings&form=lainnya`);
    await expect(page.getByTestId('version-history')).toBeVisible();
    await expect(page.getByTestId('version-history')).toContainText('Maksimal 20 versi');
    await page.getByTestId('version-label').fill('Versi uji Q4');
    await page.getByTestId('version-save').click();
    await expect(page.getByTestId('version-notice')).toContainText('Versi tersimpan.', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('version-row').first()).toContainText('Versi uji Q4');

    // Ubah isi setelah versi disimpan.
    await page.goto(`${base}/content`);
    await bride.fill('Nadia Diubah');
    await bride.blur();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    // Pulihkan versi lama (konfirmasi bawaan peramban).
    await page.goto(`${base}?menu=settings&form=lainnya`);
    page.once('dialog', (dialog) => void dialog.accept());
    await page.getByTestId('version-row').first().getByTestId('version-restore').click();
    await expect(page.getByTestId('version-notice')).toContainText('Versi dipulihkan.', {
      timeout: 20_000,
    });

    // Isi kembali seperti versi tersimpan; cadangan "Sebelum dipulihkan" bertambah.
    await page.goto(`${base}/content`);
    await expect(bride).toHaveValue('Nadia Asli');
    await page.goto(`${base}?menu=settings&form=lainnya`);
    await expect(page.getByTestId('version-row').first()).toContainText('Sebelum dipulihkan');
    await expect(page.getByTestId('version-row')).toHaveCount(2);
  });

  test('mobile 360px: tur & asisten tidak menyebabkan overflow', async ({ page }) => {
    await login(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base);

    await expect(page.getByTestId('dashboard-tour')).toBeVisible();
    await page.getByTestId('assistant-button').click();
    const panel = page.getByTestId('assistant-panel');
    await expect(panel).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

    const box = await panel.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(361);

    // Semua tombol tur/asisten punya nama aksesibel dan tinggi sentuh ≥ 44px.
    for (const testId of ['assistant-button', 'tour-next', 'tour-enough', 'assistant-mute']) {
      const target = page.getByTestId(testId);
      await expect(target).toBeVisible();
      const size = await target.boundingBox();
      expect(size?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByTestId('assistant-button')).toHaveAttribute(
      'aria-label',
      /asisten bantuan/,
    );

    // Lebar maksimum target (430px) juga tidak boleh overflow.
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 430, height: 900 });
    const wide = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(wide.scrollWidth).toBeLessThanOrEqual(wide.innerWidth + 1);
  });
});
