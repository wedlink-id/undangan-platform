import { expect, test, type Page } from '@playwright/test';

const CLIENT = { email: 'client@undangan.test', password: 'Rahasia123!' };

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(CLIENT.email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(CLIENT.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/configuration$/);
}

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/wD/6XwAAAAASUVORK5CYII=',
  'base64',
);

test.describe.serial('Editor konten, tampilan, pengaturan', () => {
  const suffix = Date.now().toString(36).slice(-6);
  const slug = `editor-${suffix}`;
  const basicSlug = `dasar-${suffix}`;
  let invitationId = '';
  let basicId = '';

  test('buat undangan dengan tema rose-garden (premium)', async ({ page }) => {
    await login(page);
    await page.goto('/configuration/new');
    await page.getByTestId('theme-option-rose-garden').click();
    await page.getByPlaceholder('Laras').fill('Sekar');
    await page.getByPlaceholder('Bima').fill('Damar');
    await page.getByPlaceholder('Bima').fill('Damar');
    await page.getByTestId('slug-input').fill(slug);
    await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('submit-invitation').click();
    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
    invitationId = new URL(page.url()).pathname.split('/').pop() ?? '';
    expect(invitationId).toHaveLength(36);

    // Undangan kedua: paket basic (minimal-mono) untuk uji kuota & gating.
    await page.goto('/configuration/new');
    await page.getByTestId('theme-option-minimal-mono').click();
    await page.getByPlaceholder('Laras').fill('Ayu');
    await page.getByPlaceholder('Bima').fill('Bima');
    await page.getByTestId('slug-input').fill(basicSlug);
    await expect(page.getByTestId('slug-status')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('submit-invitation').click();
    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
    basicId = new URL(page.url()).pathname.split('/').pop() ?? '';
    expect(basicId).toHaveLength(36);
  });

  test('form mempelai tersimpan & preview berubah real-time', async ({ page }, testInfo) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/content`);
    await expect(page.getByTestId('form-couple')).toBeVisible();

    const bride = page.locator('#bride-name');
    await bride.fill('Sekar Melati');
    await bride.blur();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    if (testInfo.project.name !== 'mobile-390') {
      const frame = page.frameLocator('[data-testid="preview-frame"]');
      await expect(frame.getByTestId('theme-root')).toContainText('Sekar Melati', {
        timeout: 20_000,
      });
    }

    // Nilai bertahan setelah reload (server action menyimpan).
    await page.reload();
    await expect(page.locator('#bride-name')).toHaveValue('Sekar Melati', { timeout: 15_000 });
  });

  test('preset kutipan mengisi teks', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/content`);
    await page.getByTestId('content-tab-quote').click();
    await page.getByLabel('Preset ayat / kutipan').selectOption('ar-rum-21');
    await expect(page.getByLabel('Teks kutipan')).toHaveValue(/Ar-Rum|pasangan dari jenismu/);
    await expect(page.getByLabel('Sumber')).toHaveValue('QS. Ar-Rum: 21');
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });
  });

  test('upload galeri memproses WebP & kuota paket basic ditolak server', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${basicId}/content`);
    await page.getByTestId('content-tab-gallery').click();
    await expect(page.getByTestId('gallery-quota')).toContainText('/2');

    const fileInput = page.getByTestId('upload-gallery-input');
    await fileInput.setInputFiles({ name: 'foto1.png', mimeType: 'image/png', buffer: PNG_1PX });
    await expect(page.getByTestId('gallery-quota')).toContainText('1/2', { timeout: 20_000 });
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    // Berkas tersimpan sebagai WebP (konversi server).
    const gallerySrc = await page.locator('img[alt^="Foto"]').first().getAttribute('src');
    expect(gallerySrc).toMatch(/.webp$/);

    await fileInput.setInputFiles({ name: 'foto2.png', mimeType: 'image/png', buffer: PNG_1PX });
    await expect(page.getByTestId('gallery-quota')).toContainText('2/2', { timeout: 20_000 });
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    // Foto ke-3 ditolak server (kuota Basic = 2), walau UI dilewati.
    const result = await page.evaluate(async (id) => {
      const png = Uint8Array.from(
        atob(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/wD/6XwAAAAASUVORK5CYII=',
        ),
        (char) => char.charCodeAt(0),
      );
      const form = new FormData();
      form.set('invitationId', id);
      form.set('kind', 'gallery');
      form.set('file', new File([png], 'foto3.png', { type: 'image/png' }));
      const response = await fetch('/api/upload', { method: 'POST', body: form });
      return { status: response.status, json: await response.json() };
    }, basicId);
    expect(result.status).toBe(403);
    expect(JSON.stringify(result.json)).toMatch(/membatasi 2 foto/i);
  });

  test('upload menolak berkas berbahaya & musik kebesaran', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/content`);

    const svg = await page.evaluate(async (id) => {
      const form = new FormData();
      form.set('invitationId', id);
      form.set('kind', 'gallery');
      form.set(
        'file',
        new File(['<svg onload="alert(1)"></svg>'], 'evil.svg', { type: 'image/png' }),
      );
      const response = await fetch('/api/upload', { method: 'POST', body: form });
      return { status: response.status, json: await response.json() };
    }, invitationId);
    expect(svg.status).toBe(400);
    expect(JSON.stringify(svg.json)).toMatch(/tidak diizinkan|JPG/i);

    const bigMusic = await page.evaluate(async (id) => {
      const form = new FormData();
      form.set('invitationId', id);
      form.set('kind', 'music');
      const bytes = new Uint8Array(3 * 1024 * 1024 + 10);
      form.set('file', new File([bytes], 'lagu.mp3', { type: 'audio/mpeg' }));
      const response = await fetch('/api/upload', { method: 'POST', body: form });
      return { status: response.status, json: await response.json() };
    }, invitationId);
    expect(bigMusic.status).toBe(400);
    expect(JSON.stringify(bigMusic.json)).toMatch(/3 MB/i);
  });

  test('ganti tema tidak menghapus konten & tema di atas paket terkunci', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/appearance`);
    await expect(page.getByTestId('theme-grid')).toBeVisible();

    // rose-garden = premium → tema eksklusif terkunci.
    await expect(page.getByTestId('apply-theme-burgundy-vintage')).toContainText('🔒');

    await page.getByTestId('apply-theme-minimal-mono').click();
    await page.getByTestId('confirm-theme-minimal-mono').click();
    await expect(page.getByTestId('theme-notice')).toContainText('Konten undangan tidak berubah', {
      timeout: 15_000,
    });

    await page.goto(`/configuration/${invitationId}/content`);
    await expect(page.locator('#bride-name')).toHaveValue('Sekar Melati');
  });

  test('warna, font, motion tersimpan & kontras diperiksa', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/appearance`);
    await page.getByTestId('appearance-tab-desain').click();
    await expect(page.getByTestId('contrast-report')).toBeVisible();
    await expect(page.getByTestId('contrast-report')).toContainText(':1');

    await page.getByLabel('Kode hex Aksen utama').fill('#f5f5f4');
    await expect(page.getByTestId('contrast-report')).toContainText('Terlalu rendah');
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    await page.getByTestId('motion-high').click();
    await page.getByTestId('reset-design').click();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });
  });

  test('varian warna & preset tata letak tidak mengubah konten', async ({ page }, testInfo) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/appearance`);
    await page.getByTestId('appearance-tab-desain').click();
    await expect(page.getByTestId('colorway-picker')).toBeVisible();

    // Varian warna: Mono → Sage (tema minimal-mono dipasang di tes sebelumnya).
    await page.getByTestId('colorway-sage').click();
    await expect(page.getByTestId('colorway-sage')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    if (testInfo.project.name !== 'mobile-390') {
      const frame = page.frameLocator('[data-testid="preview-frame"]');
      const root = frame.getByTestId('theme-root');
      // Token varian benar-benar sampai ke iframe preview.
      await expect(root).toHaveAttribute('style', /f4f6f2/i, { timeout: 20_000 });

      // Preset tata letak hero diganti → atribut data-layout berubah, konten tetap.
      await page.getByTestId('layout-hero').selectOption('hero-split');
      await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
        timeout: 15_000,
      });
      await expect(frame.locator('[data-section="hero"]')).toHaveAttribute(
        'data-layout',
        'hero-split',
        { timeout: 20_000 },
      );
      await expect(root).toContainText('Sekar Melati');
    }

    // Reload: varian & tata letak tersimpan, konten mempelai masih utuh.
    await page.reload();
    await page.getByTestId('appearance-tab-desain').click();
    await expect(page.getByTestId('colorway-sage')).toHaveAttribute('aria-pressed', 'true', {
      timeout: 15_000,
    });

    await page.goto(`/configuration/${invitationId}/content`);
    await expect(page.locator('#bride-name')).toHaveValue('Sekar Melati');

    // Kembalikan ke varian default supaya tes berikutnya tidak terpengaruh.
    await page.goto(`/configuration/${invitationId}/appearance`);
    await page.getByTestId('appearance-tab-desain').click();
    await page.getByTestId('colorway-mono').click();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });
  });

  test('urutan & visibilitas section tersimpan', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/appearance`);
    await page.getByTestId('appearance-tab-urutan').click();

    const quoteRow = page.getByTestId('section-row-quote');
    await quoteRow.getByRole('checkbox').uncheck();
    await expect(page.getByTestId('sections-status')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });

    // Section terkunci tetap tidak bisa ditampilkan.
    const lockedRow = page.getByTestId('section-row-livestream');
    await expect(lockedRow.getByRole('checkbox')).toBeDisabled();

    await page.reload();
    await page.getByTestId('appearance-tab-urutan').click();
    await expect(page.getByTestId('section-row-quote').getByRole('checkbox')).not.toBeChecked();
  });

  test('pengaturan: slug berubah, duplikat, hapus butuh konfirmasi', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/settings`);

    const newSlug = `${slug}-baru`;
    await page.getByTestId('settings-slug').fill(newSlug);
    await expect(page.getByTestId('slug-check')).toContainText('tersedia', { timeout: 10_000 });
    await page.getByTestId('save-slug').click();
    await expect(page.getByText(`Slug diperbarui menjadi /${newSlug}`)).toBeVisible({
      timeout: 15_000,
    });

    await page.reload();
    await expect(page.getByTestId('settings-slug')).toHaveValue(newSlug);

    await page.getByTestId('duplicate-invitation').click();
    await expect(page).toHaveURL(new RegExp('/configuration/[0-9a-f-]{36}$'));
    const copyId = new URL(page.url()).pathname.split('/').pop();
    expect(copyId).not.toBe(invitationId);

    // Hapus salinan: konfirmasi salah ditolak, benar berhasil.
    await page.goto(`/configuration/${copyId}/settings`);
    await page.getByTestId('delete-confirm').fill('salah');
    await page.getByTestId('delete-invitation').click();
    await expect(page.getByText('Konfirmasi tidak cocok')).toBeVisible({ timeout: 15_000 });

    await page.getByTestId('delete-confirm').fill(`${newSlug}-copy`);
    await page.getByTestId('delete-invitation').click();
    await expect(page).toHaveURL(/\/configuration$/, { timeout: 15_000 });
    await expect(page.getByText(`${newSlug}-copy`, { exact: false })).toHaveCount(0);
  });

  test('wizard menampilkan tiga langkah & menyimpan nama', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${invitationId}/wizard`);
    await expect(page.getByTestId('wizard-couple')).toBeVisible();
    await page.getByLabel('Nama mempelai pria').fill('Damar Dua');
    await page.getByTestId('wizard-next').click();
    await expect(page.getByTestId('wizard-events')).toBeVisible();
    await page.getByLabel('Nama tempat').fill('Gedung Uji');
    await page.getByTestId('wizard-next').click();
    await expect(page.getByTestId('wizard-photo')).toBeVisible();
    await expect(page.getByTestId('save-indicator')).toHaveAttribute('data-status', 'saved', {
      timeout: 15_000,
    });
  });
  test('section premium terkunci untuk undangan paket basic', async ({ page }) => {
    await login(page);
    await page.goto(`/configuration/${basicId}/content`);
    await page.getByTestId('content-tab-story').click();
    await expect(page.getByTestId('section-locked')).toBeVisible();
    await page.getByTestId('content-tab-livestream').click();
    await expect(page.getByTestId('section-locked')).toBeVisible();
  });
});
